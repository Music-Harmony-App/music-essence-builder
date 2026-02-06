import { cn } from '@/lib/utils';

interface GenreMoodCardProps {
  name: string;
  gradient: string;
  imageUrl?: string;
  onClick: () => void;
  className?: string;
}

// Predefined genre gradients
export const genreGradients: Record<string, string> = {
  'Pop': 'bg-gradient-to-br from-pink-500 to-rose-500',
  'Hip-Hop': 'bg-gradient-to-br from-yellow-500 to-orange-500',
  'R&B': 'bg-gradient-to-br from-purple-500 to-pink-500',
  'Rock': 'bg-gradient-to-br from-red-600 to-orange-500',
  'Electronic': 'bg-gradient-to-br from-cyan-500 to-blue-500',
  'Jazz': 'bg-gradient-to-br from-amber-600 to-yellow-500',
  'Classical': 'bg-gradient-to-br from-slate-500 to-gray-600',
  'Country': 'bg-gradient-to-br from-amber-500 to-orange-400',
  'Latin': 'bg-gradient-to-br from-red-500 to-yellow-500',
  'K-Pop': 'bg-gradient-to-br from-pink-400 to-purple-500',
  'Indie': 'bg-gradient-to-br from-emerald-500 to-teal-500',
  'Metal': 'bg-gradient-to-br from-gray-800 to-red-900',
  'Folk': 'bg-gradient-to-br from-green-600 to-emerald-500',
  'Reggae': 'bg-gradient-to-br from-yellow-500 to-green-500',
  'Blues': 'bg-gradient-to-br from-blue-600 to-indigo-600',
  'Workout': 'bg-gradient-to-br from-orange-500 to-red-500',
  'Chill': 'bg-gradient-to-br from-blue-400 to-purple-400',
  'Party': 'bg-gradient-to-br from-pink-500 to-yellow-400',
  'Focus': 'bg-gradient-to-br from-indigo-500 to-blue-400',
  'Sleep': 'bg-gradient-to-br from-indigo-800 to-purple-900',
  'Romance': 'bg-gradient-to-br from-rose-400 to-pink-500',
  'Happy': 'bg-gradient-to-br from-yellow-400 to-orange-400',
  'Sad': 'bg-gradient-to-br from-slate-600 to-blue-800',
};

export function GenreMoodCard({ 
  name, 
  gradient, 
  imageUrl,
  onClick,
  className 
}: GenreMoodCardProps) {
  const defaultGradient = genreGradients[name] || 'bg-gradient-to-br from-primary to-primary/70';
  
  return (
    <button
      onClick={onClick}
      className={cn(
        "relative w-full aspect-[16/9] rounded-lg overflow-hidden group transition-transform duration-200 active:scale-[0.98]",
        className
      )}
    >
      {/* Background gradient */}
      <div className={cn("absolute inset-0", gradient || defaultGradient)} />
      
      {/* Optional image on right side */}
      {imageUrl && (
        <div className="absolute right-0 top-0 bottom-0 w-1/2">
          <img 
            src={imageUrl} 
            alt={name}
            className="w-full h-full object-cover opacity-50"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-transparent to-black/20" />
        </div>
      )}
      
      {/* Genre name */}
      <div className="absolute inset-0 flex items-end p-4">
        <h3 className="text-lg font-bold text-white drop-shadow-lg">
          {name}
        </h3>
      </div>
      
      {/* Hover overlay */}
      <div className="absolute inset-0 bg-white/10 opacity-0 group-hover:opacity-100 transition-opacity" />
    </button>
  );
}
