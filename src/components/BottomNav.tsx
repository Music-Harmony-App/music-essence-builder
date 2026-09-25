import { Home, Search, Library, PlayCircle, User } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import { usePlayer } from '@/context/PlayerContext';
import { hapticPress } from '@/utils/haptics';
import { cn } from '@/lib/utils';

const navItems = [
  { icon: Home,       label: 'Home',    path: '/' },
  { icon: Search,     label: 'Search',  path: '/search' },
  { icon: PlayCircle, label: 'Reels',   path: '/reels' },
  { icon: Library,    label: 'Library', path: '/library' },
  { icon: User,       label: 'Profile', path: '/profile' },
];

function isActivePath(pathname: string, target: string): boolean {
  if (target === '/') return pathname === '/' || pathname === '/index';
  if (target === '/library') return pathname.startsWith('/library');
  if (target === '/profile') return pathname.startsWith('/profile');
  return pathname === target;
}

export function BottomNav() {
  const location = useLocation();
  const { isPlayerExpanded } = usePlayer();

  if (isPlayerExpanded) return null;

  return (
    <nav
      className="fixed left-0 right-0 bottom-0 z-[100] glass border-t md:hidden"
      style={{ borderTopColor: 'hsla(0,0%,100%,0.06)' }}
      role="navigation"
      aria-label="Primary"
    >
      <div className="flex items-stretch justify-around h-[70px] max-w-2xl mx-auto safe-area-bottom px-2">
        {navItems.map((item) => {
          const active = isActivePath(location.pathname, item.path);
          const Icon = item.icon;

          return (
            <Link
              key={item.path}
              to={item.path}
              onClick={() => hapticPress()}
              aria-current={active ? 'page' : undefined}
              className="relative flex flex-col items-center justify-center gap-[3px] flex-1 touch-manipulation press"
            >
              <Icon
                className={cn(
                  'transition-all duration-200',
                  active ? 'text-text-primary' : 'text-text-muted'
                )}
                size={24}
                strokeWidth={active ? 2.2 : 1.8}
                fill={active ? 'currentColor' : 'none'}
              />
              <span
                className={cn(
                  'text-[10px] font-semibold transition-colors tracking-tight',
                  active ? 'text-text-primary' : 'text-text-muted'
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
