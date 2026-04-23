import { useNavigate } from 'react-router-dom';
import { ChevronLeft, Music2, Search, User as UserIcon } from 'lucide-react';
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
    // Signed-in users get their initial; signed-out users get a user icon (no confusing letter).
    return user?.email?.charAt(0).toUpperCase() || null;
  };

  return (
    <header
      className={cn(
        "sticky top-0 z-20 transition-all duration-300 safe-area-top",
        transparent ? "bg-transparent" : "bg-background",
        className
      )}
    >
      <div className="flex items-center justify-between px-5 h-14">
        <div className="flex items-center gap-3 flex-1 min-w-0">
          {showBack ? (
            <button
              onClick={() => { hapticPress(); navigate(-1); }}
              className="p-2 -ml-2 rounded-full hover:bg-muted transition-colors"
            >
              <ChevronLeft className="w-5 h-5 text-foreground" />
            </button>
          ) : (
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-primary flex items-center justify-center">
                <Music2 className="w-4 h-4 text-primary-foreground" />
              </div>
              <span className="text-lg font-extrabold text-foreground tracking-tight">VibeStream</span>
            </div>
          )}

          {title && (
            <h1 className="text-lg font-bold text-foreground truncate">{title}</h1>
          )}
        </div>

        <div className="flex items-center gap-2">
          {showSearch && !showBack && (
            <button
              onClick={() => { hapticPress(); navigate('/search'); }}
              className="p-2 rounded-full hover:bg-muted transition-colors"
            >
              <Search className="w-5 h-5 text-foreground" />
            </button>
          )}
          {!showBack && (
            <button
              onClick={() => { hapticPress(); navigate(user ? '/profile' : '/auth'); }}
              className="touch-manipulation"
            >
              <Avatar className="w-8 h-8 ring-2 ring-border">
                <AvatarImage src={undefined} />
                <AvatarFallback className="bg-muted text-muted-foreground text-xs font-bold">
                  {getUserInitial() ?? <UserIcon className="w-4 h-4" />}
                </AvatarFallback>
              </Avatar>
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
