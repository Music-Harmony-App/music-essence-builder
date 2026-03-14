import { Home, Compass, Library, PlayCircle, User } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import { usePlayer } from '@/context/PlayerContext';
import { hapticPress } from '@/utils/haptics';
import { cn } from '@/lib/utils';

const navItems = [
  { icon: Home, label: 'Home', path: '/' },
  { icon: Compass, label: 'Explore', path: '/explore' },
  { icon: PlayCircle, label: 'Reels', path: '/reels' },
  { icon: Library, label: 'Library', path: '/library' },
];

export function BottomNav() {
  const location = useLocation();
  const { isPlayerExpanded } = usePlayer();

  if (isPlayerExpanded) return null;

  return (
    <nav className="fixed left-0 right-0 bottom-0 z-40 bg-background border-t border-border safe-area-bottom">
      <div className="flex items-center justify-around h-[66px] max-w-lg mx-auto">
        {navItems.map((item) => {
          const isActive =
            location.pathname === item.path ||
            (item.path === '/library' && location.pathname.startsWith('/library')) ||
            (item.path === '/explore' && (location.pathname === '/explore' || location.pathname === '/search')) ||
            (item.path === '/reels' && location.pathname === '/reels');
          const Icon = item.icon;

          return (
            <Link
              key={item.path}
              to={item.path}
              onClick={() => hapticPress()}
              className="flex flex-col items-center justify-center gap-1 flex-1 py-2 touch-manipulation relative"
            >
              {isActive && (
                <div className="absolute top-0 left-1/2 -translate-x-1/2 w-8 h-[3px] rounded-b-full bg-primary" />
              )}
              <Icon
                className={cn(
                  "w-[22px] h-[22px] transition-colors duration-200",
                  isActive ? "text-primary" : "text-muted-foreground"
                )}
                strokeWidth={isActive ? 2.5 : 1.8}
                fill={isActive && item.icon === Home ? 'currentColor' : 'none'}
              />
              <span
                className={cn(
                  "text-[10px] transition-colors duration-200",
                  isActive ? "text-primary font-bold" : "text-muted-foreground font-medium"
                )}
              >
                {item.label}
              </span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
