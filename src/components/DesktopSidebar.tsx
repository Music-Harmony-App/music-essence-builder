import { NavLink, useLocation } from 'react-router-dom';
import { Disc3, Home, Library, ListMusic, Search, Settings, User, Video, Wallet, Users } from 'lucide-react';
import { cn } from '@/lib/utils';

const items = [
  { label: 'Home', path: '/', icon: Home },
  { label: 'Search', path: '/search', icon: Search },
  { label: 'Albums', path: '/albums', icon: Disc3 },
  { label: 'Reels', path: '/reels', icon: Video },
  { label: 'Library', path: '/library', icon: Library },
  { label: 'Community', path: '/community', icon: Users },
  { label: 'Earnings', path: '/earnings', icon: Wallet },
  { label: 'Artist Portal', path: '/artist-portal', icon: ListMusic },
];

export function DesktopSidebar() {
  const { pathname } = useLocation();

  return (
    <aside className="fixed inset-y-0 left-0 z-[80] hidden w-64 border-r border-border bg-background md:flex md:flex-col">
      <NavLink to="/" className="flex h-16 items-center gap-3 border-b border-border px-6">
        <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary text-primary-foreground">
          <Disc3 className="h-5 w-5" />
        </span>
        <span className="text-lg font-bold text-foreground">VibeStream</span>
      </NavLink>
      <nav aria-label="Primary" className="flex-1 space-y-1 overflow-y-auto px-3 py-5">
        {items.map(({ label, path, icon: Icon }) => {
          const active = path === '/' ? pathname === '/' : pathname === path || (path === '/library' && pathname.startsWith('/library'));
          return (
            <NavLink
              key={path}
              to={path}
              aria-current={active ? 'page' : undefined}
              className={cn(
                'flex min-h-11 items-center gap-3 rounded-lg px-3 text-sm font-medium transition-colors',
                active ? 'bg-primary/10 text-primary' : 'text-muted-foreground hover:bg-muted hover:text-foreground',
              )}
            >
              <Icon className="h-[18px] w-[18px]" />
              {label}
            </NavLink>
          );
        })}
      </nav>
      <div className="border-t border-border p-3">
        <NavLink
          to="/profile"
          className={({ isActive }) => cn('flex min-h-11 items-center gap-3 rounded-lg px-3 text-sm font-medium', isActive ? 'bg-primary/10 text-primary' : 'text-muted-foreground hover:bg-muted hover:text-foreground')}
        >
          <User className="h-[18px] w-[18px]" /> Profile
        </NavLink>
        <NavLink
          to="/settings"
          className={({ isActive }) => cn('flex min-h-11 items-center gap-3 rounded-lg px-3 text-sm font-medium', isActive ? 'bg-primary/10 text-primary' : 'text-muted-foreground hover:bg-muted hover:text-foreground')}
        >
          <Settings className="h-[18px] w-[18px]" /> Settings
        </NavLink>
      </div>
    </aside>
  );
}