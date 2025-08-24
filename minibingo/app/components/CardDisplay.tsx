"use client";

import { TilesetManager } from '../../lib/tileset-config';

interface CardDisplayProps {
  cardNumber: number | null;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  showNumber?: boolean;
  className?: string;
}

const SIZE_CONFIGS = {
  sm: { width: 60, height: 80 },
  md: { width: 80, height: 106 },
  lg: { width: 120, height: 160 },
  xl: { width: 200, height: 266 }
};

export function CardDisplay({ 
  cardNumber, 
  size = 'md', 
  showNumber = true,
  className = '' 
}: CardDisplayProps) {
  if (!cardNumber || cardNumber < 1 || cardNumber > 24) {
    return (
      <div 
        className={`bg-gray-700 border-2 border-gray-600 rounded-lg flex items-center justify-center ${className}`}
        style={{
          width: SIZE_CONFIGS[size].width,
          height: SIZE_CONFIGS[size].height
        }}
      >
        <div className="text-gray-400 text-sm">?</div>
      </div>
    );
  }

  const cardStyles = TilesetManager.getCardStyles(cardNumber, SIZE_CONFIGS[size]);

  return (
    <div className={`relative rounded-lg overflow-hidden border-2 border-yellow-400 ${className}`}>
      {/* Card Image from Tileset */}
      <div 
        style={cardStyles}
        className="block"
      />
      
      {/* Card Number Overlay */}
      {showNumber && (
        <div className="absolute top-1 left-1 bg-black/70 text-white text-xs px-1 rounded font-bold">
          {cardNumber}
        </div>
      )}
      
      {/* Glow effect for current card */}
      <div className="absolute inset-0 bg-yellow-400/20 animate-pulse" />
    </div>
  );
}

interface CurrentCardDisplayProps {
  cardNumber: number | null;
  cardIndex: number;
  totalCards: number;
  timeRemaining: number;
  nextCardIn: number;
}

export function CurrentCardDisplay({ 
  cardNumber, 
  cardIndex, 
  totalCards, 
  timeRemaining,
  nextCardIn 
}: CurrentCardDisplayProps) {
  const formatTime = (ms: number) => {
    const seconds = Math.ceil(ms / 1000);
    return seconds.toString();
  };

  return (
    <div className="bg-[var(--app-card-bg)] rounded-xl p-6 border border-[var(--app-card-border)]">
      <div className="text-center">
        {/* Header */}
        <div className="mb-4">
          <h2 className="text-xl font-bold text-[var(--app-foreground)] mb-2">
            Current Card
          </h2>
          <div className="flex justify-center items-center space-x-4 text-sm text-[var(--app-foreground-muted)]">
            <span>Card {cardIndex + 1} of {totalCards}</span>
            <span>•</span>
            <span>Time: {formatTime(timeRemaining)}s</span>
            {nextCardIn > 0 && (
              <>
                <span>•</span>
                <span>Next in: {formatTime(nextCardIn)}s</span>
              </>
            )}
          </div>
        </div>

        {/* Card Display */}
        <div className="flex justify-center mb-4">
          <CardDisplay 
            cardNumber={cardNumber} 
            size="xl" 
            showNumber={true}
            className="shadow-2xl"
          />
        </div>

        {/* Card Number */}
        {cardNumber && (
          <div className="text-3xl font-bold text-[var(--app-accent)] mb-2">
            Card #{cardNumber}
          </div>
        )}

        {/* Progress Bar */}
        <div className="w-full bg-[var(--app-gray)] rounded-full h-3 mb-2">
          <div 
            className="bg-[var(--app-accent)] h-3 rounded-full transition-all duration-300"
            style={{ width: `${((cardIndex + 1) / totalCards) * 100}%` }}
          />
        </div>
        
        <div className="text-xs text-[var(--app-foreground-muted)]">
          Progress: {cardIndex + 1}/{totalCards} cards revealed
        </div>
      </div>
    </div>
  );
}