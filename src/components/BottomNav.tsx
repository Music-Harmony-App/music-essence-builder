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
    <nav className="fixed left-0 right-0 bottom-0 z-40 bg-background/95 backdrop-blur-md border-t border-border/50 safe-area-bottom">
      <div className="flex items-center justify-around h-[56px] max-w-lg mx-auto">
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
              className="flex flex-col items-center justify-center gap-0.5 flex-1 py-1.5 touch-manipulation"
            >
              <Icon
                className={cn(
                  "w-[22px] h-[22px] transition-colors duration-150",
                  isActive ? "text-foreground" : "text-muted-foreground"
                )}
                strokeWidth={isActive ? 2.5 : 1.8}
                fill={isActive ? 'currentColor' : 'none'}
              />
              <span
                className={cn(
                  "text-[10px] transition-colors duration-150",
                  isActive ? "text-foreground font-bold" : "text-muted-foreground font-medium"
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
