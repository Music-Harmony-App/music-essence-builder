import { Link, useNavigate } from 'react-router-dom';
import { Search, ChevronLeft, Music2 } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { hapticPress } from '@/utils/haptics';
import { cn } from '@/lib/utils';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';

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

  const getUserInitial = () => {
    if (!user) return 'G';
    return user.email?.charAt(0).toUpperCase() || 'U';
  };

  const getAppTitle = () => {
    return 'VibeStream';
  };

  return (
    <header className={cn(
      "sticky top-0 z-20 transition-all duration-300 safe-area-top",
      transparent ? "bg-transparent" : "bg-background",
      className
    )}>
      <div className="flex items-center justify-between px-4 h-14">
        {/* Left section - Logo or Back */}
        <div className="flex items-center gap-3 flex-1 min-w-0">
          {showBack ? (
            <button 
              onClick={() => {
                hapticPress();
                navigate(-1);
              }}
              className="p-2 -ml-2 rounded-full hover:bg-muted active:bg-muted/80 transition-colors touch-manipulation"
            >
              <ChevronLeft className="w-6 h-6 text-foreground" />
            </button>
          ) : (
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center">
                <Music2 className="w-5 h-5 text-primary-foreground" />
              </div>
              <span className="text-lg font-bold text-foreground">{getAppTitle()}</span>
            </div>
          )}
          
          {title && (
            <h1 className="text-lg font-bold text-foreground truncate">
              {title}
            </h1>
          )}
        </div>

        {/* Right section */}
        <div className="flex items-center gap-2">
          {showSearch && !showBack && (
            <Link 
              to="/search" 
              onClick={() => hapticPress()}
              className="p-2 rounded-full hover:bg-muted active:bg-muted/80 transition-colors touch-manipulation"
            >
              <Search className="w-5 h-5 text-foreground" />
            </Link>
          )}
          
          {/* User Avatar */}
          {!showBack && (
            <button 
              onClick={() => {
                hapticPress();
                navigate(user ? '/profile' : '/auth');
              }}
              className="touch-manipulation"
            >
              <Avatar className="w-8 h-8 ring-2 ring-border">
                <AvatarImage src={undefined} />
                <AvatarFallback className="bg-muted text-muted-foreground text-sm font-semibold">
                  {getUserInitial()}
                </AvatarFallback>
              </Avatar>
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
