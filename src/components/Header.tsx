import { Bell, Search, User } from 'lucide-react';
import { cn } from '@/lib/utils';

interface HeaderProps {
  showLogo?: boolean;
  showNotification?: boolean;
}

export function Header({ showLogo = true, showNotification = true }: HeaderProps) {
  return (
    <header className="sticky top-0 z-20 flex items-center justify-between px-4 py-3 bg-background/80 backdrop-blur-lg">
      {showLogo && (
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-full bg-primary flex items-center justify-center">
            <svg viewBox="0 0 24 24" className="w-5 h-5 text-primary-foreground" fill="currentColor">
              <polygon points="10,8 16,12 10,16" />
            </svg>
          </div>
          <span className="text-lg font-semibold text-foreground">Music</span>
        </div>
      )}

      <div className="flex items-center gap-2">
        {showNotification && (
          <button className="p-2 rounded-full hover:bg-secondary transition-colors">
            <Bell className="w-5 h-5 text-foreground" strokeWidth={1.5} />
          </button>
        )}
        <button className="p-2 rounded-full hover:bg-secondary transition-colors">
          <Search className="w-5 h-5 text-foreground" strokeWidth={1.5} />
        </button>
        <button className="w-8 h-8 rounded-full bg-secondary overflow-hidden">
          <User className="w-5 h-5 mx-auto mt-1.5 text-muted-foreground" strokeWidth={1.5} />
        </button>
      </div>
    </header>
  );
}
