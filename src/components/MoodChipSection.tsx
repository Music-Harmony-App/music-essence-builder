import { cn } from '@/lib/utils';

interface MoodChip {
  id: string;
  name: string;
}

const defaultMoods: MoodChip[] = [
  { id: 'all', name: 'All' },
  { id: 'relax', name: 'Relax' },
  { id: 'energize', name: 'Energize' },
  { id: 'workout', name: 'Workout' },
  { id: 'focus', name: 'Focus' },
  { id: 'commute', name: 'Commute' },
  { id: 'party', name: 'Party' },
  { id: 'sleep', name: 'Sleep' },
  { id: 'romance', name: 'Romance' },
  { id: 'sad', name: 'Sad' },
];

interface MoodChipSectionProps {
  moods?: MoodChip[];
  activeMood: string | null;
  onMoodChange: (moodId: string | null) => void;
  className?: string;
}

export function MoodChipSection({ 
  moods = defaultMoods, 
  activeMood, 
  onMoodChange,
  className 
}: MoodChipSectionProps) {
  const handleChipClick = (moodId: string) => {
    if (moodId === 'all') {
      onMoodChange(null);
    } else if (activeMood === moodId) {
      onMoodChange(null); // Deselect if clicking active chip
    } else {
      onMoodChange(moodId);
    }
  };

  return (
    <div className={cn("flex gap-2 overflow-x-auto scrollbar-hide pb-1 px-4", className)}>
      {moods.map((mood, idx) => {
        const isActive = mood.id === 'all' ? activeMood === null : activeMood === mood.id;
        
        return (
          <button
            key={mood.id}
            onClick={() => handleChipClick(mood.id)}
            className={cn(
              "chip whitespace-nowrap flex-shrink-0 animate-fade-in opacity-0",
              isActive ? "chip-filled" : "chip-outlined"
            )}
            style={{ animationDelay: `${idx * 0.03}s` }}
          >
            {mood.name}
          </button>
        );
      })}
    </div>
  );
}
