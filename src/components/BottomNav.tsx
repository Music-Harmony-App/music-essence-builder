import { Home, Compass, Library, Sparkles, User } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import { usePlayer } from '@/context/PlayerContext';
import { cn } from '@/lib/utils';

const navItems = [
  { icon: Home, label: 'Home', path: '/' },
  { icon: Compass, label: 'Explore', path: '/explore' },
  { icon: Library, label: 'Library', path: '/library' },
  { icon: Sparkles, label: 'Premium', path: '/premium', hideIfPremium: true },
];

export function BottomNav() {
  const location = useLocation();
  const { user } = useAuth();
  const { isPlayerExpanded } = usePlayer();

  // Hide when full player is open
  if (isPlayerExpanded) return null;

  // Filter out premium if user is premium (placeholder logic)
  const visibleItems = navItems.filter(item => !item.hideIfPremium || !user);

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-40 bg-background border-t border-border safe-area-bottom">
      <div className="flex items-center justify-around h-16 max-w-lg mx-auto">
        {visibleItems.map((item) => {
          const isActive = location.pathname === item.path;
          const Icon = item.icon;
          
          return (
            <Link
              key={item.path}
              to={item.path}
              className={cn(
                "flex flex-col items-center justify-center gap-0.5 flex-1 py-2 transition-all duration-200",
                isActive 
                  ? "text-primary" 
                  : "text-muted-foreground"
              )}
            >
              <div className={cn(
                "transition-transform duration-200",
                isActive && "scale-105"
              )}>
                <Icon 
                  className="w-6 h-6" 
                  strokeWidth={isActive ? 2.5 : 2}
                  fill={isActive ? "currentColor" : "none"}
                />
              </div>
              <span className={cn(
                "text-[10px] font-medium transition-all duration-200",
                isActive && "font-semibold"
              )}>
                {item.label}
              </span>
            </Link>
          );
        })}
        
        {/* Profile tab */}
        <Link
          to="/profile"
          className={cn(
            "flex flex-col items-center justify-center gap-0.5 flex-1 py-2 transition-all duration-200",
            location.pathname === '/profile'
              ? "text-primary" 
              : "text-muted-foreground"
          )}
        >
          <div className={cn(
            "w-6 h-6 rounded-full bg-muted flex items-center justify-center overflow-hidden transition-transform duration-200",
            location.pathname === '/profile' && "ring-2 ring-primary scale-105"
          )}>
            <User className="w-4 h-4" />
          </div>
          <span className={cn(
            "text-[10px] font-medium transition-all duration-200",
            location.pathname === '/profile' && "font-semibold"
          )}>
            Profile
          </span>
        </Link>
      </div>
    </nav>
  );
}
