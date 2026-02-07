import { Home, Search, Heart, User } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import { usePlayer } from '@/context/PlayerContext';
import { hapticPress } from '@/utils/haptics';
import { cn } from '@/lib/utils';

const navItems = [
  { icon: Home, label: 'Home', path: '/' },
  { icon: Search, label: 'Explore', path: '/explore' },
  { icon: Heart, label: 'Collection', path: '/library' },
];

export function BottomNav() {
  const location = useLocation();
  const { user } = useAuth();
  const { isPlayerExpanded, currentSong } = usePlayer();

  // Hide when full player is open
  if (isPlayerExpanded) return null;

  // Calculate if mini-player is visible
  const hasMiniPlayer = !!currentSong;

  return (
    <nav 
      className={cn(
        "fixed left-0 right-0 z-40 bg-background border-t border-border safe-area-bottom transition-all duration-300",
        hasMiniPlayer ? "bottom-[72px]" : "bottom-0"
      )}
    >
      <div className="flex items-center justify-around h-16 max-w-lg mx-auto px-4">
        {navItems.map((item) => {
          const isActive = location.pathname === item.path || 
            (item.path === '/library' && location.pathname.startsWith('/library'));
          const Icon = item.icon;
          
          return (
            <Link
              key={item.path}
              to={item.path}
              onClick={() => hapticPress()}
              className={cn(
                "flex flex-col items-center justify-center gap-1 flex-1 py-2 transition-all duration-200 touch-manipulation"
              )}
            >
              <div className={cn(
                "p-1.5 rounded-full transition-all duration-200",
                isActive && "bg-primary/10"
              )}>
                <Icon 
                  className={cn(
                    "w-6 h-6 transition-colors duration-200",
                    isActive ? "text-primary" : "text-muted-foreground"
                  )}
                  strokeWidth={isActive ? 2.5 : 2}
                  fill={isActive && item.icon === Heart ? "currentColor" : "none"}
                />
              </div>
              <span className={cn(
                "text-[11px] transition-colors duration-200",
                isActive 
                  ? "text-primary font-semibold" 
                  : "text-muted-foreground font-medium"
              )}>
                {item.label}
              </span>
            </Link>
          );
        })}
        
        {/* Profile tab */}
        <Link
          to="/profile"
          onClick={() => hapticPress()}
          className="flex flex-col items-center justify-center gap-1 flex-1 py-2 transition-all duration-200 touch-manipulation"
        >
          <div className={cn(
            "p-1.5 rounded-full transition-all duration-200",
            location.pathname === '/profile' && "bg-primary/10"
          )}>
            <User 
              className={cn(
                "w-6 h-6 transition-colors duration-200",
                location.pathname === '/profile' ? "text-primary" : "text-muted-foreground"
              )}
              strokeWidth={location.pathname === '/profile' ? 2.5 : 2}
            />
          </div>
          <span className={cn(
            "text-[11px] transition-colors duration-200",
            location.pathname === '/profile'
              ? "text-primary font-semibold" 
              : "text-muted-foreground font-medium"
          )}>
            Profile
          </span>
        </Link>
      </div>
    </nav>
  );
}
