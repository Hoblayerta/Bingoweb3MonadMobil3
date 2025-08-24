"use client";

import { getCardBackgroundPosition } from '../../lib/tileset-utils';

interface CalledNumberProps {
  number: number;
  isCurrentNumber?: boolean;
  size?: 'sm' | 'md' | 'lg';
}

export function CalledNumber({ number, isCurrentNumber = false, size = 'md' }: CalledNumberProps) {
  const sizeClasses = {
    sm: 'w-12 h-12',
    md: 'w-16 h-16', 
    lg: 'w-24 h-24'
  };

  const borderClasses = isCurrentNumber 
    ? 'border-[var(--app-accent)] ring-4 ring-[var(--app-accent)]/30 shadow-lg' 
    : 'border-[var(--app-card-border)]';

  return (
    <div className={`
      ${sizeClasses[size]} rounded-lg border-2 relative overflow-hidden bg-white
      ${borderClasses} transition-all duration-300
      ${isCurrentNumber ? 'animate-pulse scale-110' : ''}
    `}>
      {/* Card Image from Tileset */}
      <div 
        className="w-full h-full bg-center bg-contain bg-no-repeat"
        style={{
          backgroundImage: `url(/tilesets/cards_tileset_${number <= 12 ? '1' : '2'}.png)`,
          backgroundPosition: `${getCardBackgroundPosition(number)}`,
          backgroundSize: `${4 * 100}% ${3 * 100}%`, // 4x3 grid
        }}
      />

      {/* Number overlay for debugging */}
      {process.env.NODE_ENV === 'development' && (
        <div className="absolute bottom-0 right-0 bg-black/70 text-white text-xs px-1">
          {number}
        </div>
      )}

      {/* Current number highlight */}
      {isCurrentNumber && (
        <div className="absolute inset-0 bg-[var(--app-accent)]/20 backdrop-blur-[1px]" />
      )}
    </div>
  );
}

