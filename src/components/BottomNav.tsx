import { Home, Compass, Bookmark, Layers, User } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import { cn } from '@/lib/utils';

const navItems = [
  { icon: Home, label: 'Home', path: '/' },
  { icon: Layers, label: 'Samples', path: '/samples' },
  { icon: Compass, label: 'Explore', path: '/explore' },
  { icon: Bookmark, label: 'Library', path: '/library' },
];

export function BottomNav() {
  const location = useLocation();

  return (
    <nav className="fixed bottom-4 left-4 right-4 z-40">
      <div className="glass-strong rounded-[24px] shadow-lg">
        <div className="flex items-center justify-around h-16 max-w-lg mx-auto px-2">
          {navItems.map((item) => {
            const isActive = location.pathname === item.path;
            const Icon = item.icon;
            
            return (
              <Link
                key={item.path}
                to={item.path}
                className={cn(
                  "relative flex flex-col items-center justify-center gap-1 flex-1 py-2 transition-all duration-300",
                  isActive 
                    ? "text-primary" 
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                {isActive && (
                  <div className="absolute -top-1 w-8 h-1 bg-primary rounded-full glow-sm" />
                )}
                <div className={cn(
                  "p-2 rounded-xl transition-all duration-300",
                  isActive && "bg-primary/15"
                )}>
                  <Icon 
                    className={cn(
                      "w-5 h-5 transition-all duration-200",
                    )} 
                    fill={isActive ? "currentColor" : "none"}
                    strokeWidth={isActive ? 2 : 1.5}
                  />
                </div>
                <span className={cn(
                  "text-[10px] font-medium",
                  isActive ? "text-primary" : "text-muted-foreground"
                )}>
                  {item.label}
                </span>
              </Link>
            );
          })}
        </div>
      </div>
    </nav>
  );
}