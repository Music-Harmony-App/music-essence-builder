import { Link, useNavigate } from 'react-router-dom';
import { Search, Settings, Cast, ChevronLeft, LogIn, User } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { cn } from '@/lib/utils';

interface HeaderProps {
  title?: string;
  showBack?: boolean;
  showSearch?: boolean;
  showSettings?: boolean;
  showCast?: boolean;
  transparent?: boolean;
  className?: string;
}

export function Header({ 
  title,
  showBack = false,
  showSearch = true, 
  showSettings = false,
  showCast = false,
  transparent = false,
  className,
}: HeaderProps) {
  const { user } = useAuth();
  const navigate = useNavigate();

  // Time-based greeting
  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good morning';
    if (hour < 18) return 'Good afternoon';
    return 'Good evening';
  };

  const getUserDisplayName = () => {
    if (!user) return 'Guest';
    return user.email?.split('@')[0] || 'User';
  };

  return (
    <header className={cn(
      "sticky top-0 z-20 transition-all duration-300",
      transparent ? "bg-transparent" : "bg-background/95 backdrop-blur-sm",
      className
    )}>
      <div className="flex items-center justify-between px-4 h-14">
        {/* Left section */}
        <div className="flex items-center gap-3 flex-1">
          {showBack ? (
            <button 
              onClick={() => navigate(-1)}
              className="icon-button -ml-2"
            >
              <ChevronLeft className="w-6 h-6" />
            </button>
          ) : user ? (
            <button 
              onClick={() => navigate('/profile')}
              className="w-9 h-9 rounded-full bg-primary flex items-center justify-center flex-shrink-0"
            >
              <User className="w-5 h-5 text-primary-foreground" strokeWidth={2} />
            </button>
          ) : null}
          
          {title ? (
            <h1 className="text-lg font-semibold text-foreground truncate">
              {title}
            </h1>
          ) : !showBack && (
            <div className="min-w-0">
              <p className="text-xs text-muted-foreground">{getGreeting()}</p>
              <h1 className="text-base font-semibold text-foreground truncate">
                {getUserDisplayName()}
              </h1>
            </div>
          )}
        </div>

        {/* Right section */}
        <div className="flex items-center gap-1">
          {showCast && (
            <button className="icon-button">
              <Cast className="w-5 h-5 text-foreground" strokeWidth={2} />
            </button>
          )}
          {showSearch && (
            <Link to="/search" className="icon-button">
              <Search className="w-5 h-5 text-foreground" strokeWidth={2} />
            </Link>
          )}
          {showSettings && (
            <Link to="/settings" className="icon-button">
              <Settings className="w-5 h-5 text-foreground" strokeWidth={2} />
            </Link>
          )}
          {!user && (
            <button 
              onClick={() => navigate('/auth')}
              className="flex items-center gap-2 ml-1 px-4 py-2 bg-primary text-primary-foreground rounded-full text-sm font-medium"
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
