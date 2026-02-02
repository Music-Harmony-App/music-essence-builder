import { useState, useEffect } from 'react';
import { Moon, Clock, X, Check } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

interface SleepTimerModalProps {
  isOpen: boolean;
  onClose: () => void;
  sleepTimerEnd: number | null;
  onSetTimer: (minutes: number | null) => void;
}

const TIMER_OPTIONS = [
  { label: '5 min', minutes: 5 },
  { label: '15 min', minutes: 15 },
  { label: '30 min', minutes: 30 },
  { label: '45 min', minutes: 45 },
  { label: '1 hour', minutes: 60 },
  { label: '2 hours', minutes: 120 },
];

export function SleepTimerModal({ isOpen, onClose, sleepTimerEnd, onSetTimer }: SleepTimerModalProps) {
  const [timeRemaining, setTimeRemaining] = useState<string | null>(null);

  useEffect(() => {
    if (!sleepTimerEnd) {
      setTimeRemaining(null);
      return;
    }

    const updateRemaining = () => {
      const now = Date.now();
      const remaining = sleepTimerEnd - now;
      
      if (remaining <= 0) {
        setTimeRemaining(null);
        return;
      }

      const minutes = Math.floor(remaining / 60000);
      const seconds = Math.floor((remaining % 60000) / 1000);
      setTimeRemaining(`${minutes}:${seconds.toString().padStart(2, '0')}`);
    };

    updateRemaining();
    const interval = setInterval(updateRemaining, 1000);
    return () => clearInterval(interval);
  }, [sleepTimerEnd]);

  const handleSetTimer = (minutes: number) => {
    onSetTimer(minutes);
    onClose();
  };

  const handleCancelTimer = () => {
    onSetTimer(null);
    onClose();
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="bg-card border-border max-w-sm mx-4">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Moon className="w-5 h-5 text-primary" />
            Sleep Timer
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          {/* Current timer status */}
          {sleepTimerEnd && timeRemaining && (
            <div className="flex items-center justify-between p-4 rounded-xl bg-primary/10 border border-primary/20">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-primary/20 flex items-center justify-center">
                  <Clock className="w-5 h-5 text-primary" />
                </div>
                <div>
                  <p className="text-sm font-medium">Timer active</p>
                  <p className="text-2xl font-bold text-primary">{timeRemaining}</p>
                </div>
              </div>
              <Button
                variant="ghost"
                size="icon"
                onClick={handleCancelTimer}
                className="text-destructive hover:text-destructive hover:bg-destructive/10"
              >
                <X className="w-5 h-5" />
              </Button>
            </div>
          )}

          {/* Timer options */}
          <div className="grid grid-cols-3 gap-2">
            {TIMER_OPTIONS.map((option) => {
              const isActive = sleepTimerEnd && 
                Math.abs((sleepTimerEnd - Date.now()) / 60000 - option.minutes) < 1;
              
              return (
                <button
                  key={option.minutes}
                  onClick={() => handleSetTimer(option.minutes)}
                  className={cn(
                    "flex flex-col items-center justify-center p-4 rounded-xl transition-all",
                    "border-2",
                    isActive 
                      ? "bg-primary/10 border-primary text-primary" 
                      : "bg-secondary/50 border-transparent hover:bg-secondary hover:border-primary/30"
                  )}
                >
                  {isActive && <Check className="w-4 h-4 mb-1" />}
                  <span className="text-sm font-medium">{option.label}</span>
                </button>
              );
            })}
          </div>

          {/* End of track option */}
          <button
            onClick={() => {
              onSetTimer(-1); // Special value for "end of track"
              onClose();
            }}
            className={cn(
              "w-full flex items-center justify-center gap-2 p-4 rounded-xl transition-all",
              "bg-secondary/50 border-2 border-transparent hover:bg-secondary hover:border-primary/30"
            )}
          >
            <Moon className="w-4 h-4" />
            <span className="text-sm font-medium">End of current track</span>
          </button>

          {/* Info text */}
          <p className="text-xs text-center text-muted-foreground">
            Music will fade out and stop when the timer ends
          </p>
        </div>
      </DialogContent>
    </Dialog>
  );
}
