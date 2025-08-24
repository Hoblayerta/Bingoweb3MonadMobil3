"use client";

import { BingoBoard as IBingoBoard, BingoCard } from '../../lib/bingo-game';
import { TilesetManager } from '../../lib/tileset-config';

interface BingoBoardProps {
  board: IBingoBoard;
  isCurrentPlayer?: boolean;
  showValues?: boolean;
  onCardClick?: (card: BingoCard) => void;
}

export function BingoBoard({ 
  board, 
  isCurrentPlayer = false, 
  showValues = true,
  onCardClick 
}: BingoBoardProps) {
  // Calculate stats manually for new system
  const totalCards = 9;
  const markedCards = board.cards.flat().filter(card => card.marked).length;
  const percentage = Math.round((markedCards / totalCards) * 100);
  const stats = { totalCards, markedCards, percentage };

  return (
    <div className="bg-[var(--app-card-bg)] rounded-xl p-4 border border-[var(--app-card-border)]">
      {/* Board Header */}
      <div className="flex justify-between items-center mb-3">
        <h3 className="text-sm font-medium text-[var(--app-foreground)]">
          {isCurrentPlayer ? 'Your Board' : `Player ${board.playerId.slice(-6)}`}
        </h3>
        <div className="flex items-center space-x-2 text-xs text-[var(--app-foreground-muted)]">
          <span>{stats.markedCards}/{stats.totalCards}</span>
          <span className={`px-2 py-1 rounded-full ${board.isWinner ? 'bg-green-500/20 text-green-400' : 'bg-blue-500/20 text-blue-400'}`}>
            {board.isWinner ? 'WINNER!' : `${stats.percentage}%`}
          </span>
        </div>
      </div>

      {/* 3x3 Grid */}
      <div className="grid grid-cols-3 gap-2">
        {board.cards.map((row, rowIndex) =>
          row.map((card, colIndex) => (
            <BingoCardComponent
              key={`${rowIndex}-${colIndex}`}
              card={card}
              showValue={showValues}
              onClick={() => onCardClick?.(card)}
              clickable={isCurrentPlayer && !board.isWinner}
            />
          ))
        )}
      </div>

      {/* Progress Bar */}
      <div className="mt-3">
        <div className="w-full bg-[var(--app-gray)] rounded-full h-2">
          <div 
            className={`h-2 rounded-full transition-all duration-300 ${
              board.isWinner ? 'bg-green-500' : 'bg-[var(--app-accent)]'
            }`}
            style={{ width: `${stats.percentage}%` }}
          />
        </div>
      </div>
    </div>
  );
}

interface BingoCardComponentProps {
  card: BingoCard;
  showValue: boolean;
  onClick?: () => void;
  clickable?: boolean;
}

function BingoCardComponent({ card, showValue, onClick, clickable = false }: BingoCardComponentProps) {
  const handleClick = () => {
    if (clickable && onClick) {
      onClick();
    }
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      disabled={!clickable}
      className={`
        aspect-square rounded-lg border-2 relative overflow-hidden
        transition-all duration-300 bg-gradient-to-br from-white to-gray-50
        transform-gpu hover:scale-105 active:scale-95
        ${card.marked 
          ? 'border-[var(--app-accent)] ring-4 ring-[var(--app-accent)]/30 shadow-lg shadow-[var(--app-accent)]/25' 
          : 'border-[var(--app-card-border)] hover:border-[var(--app-accent-light)] hover:shadow-md'
        }
        ${clickable ? 'cursor-pointer hover:ring-2 hover:ring-[var(--app-accent-light)]/20' : 'cursor-default'}
        ${!clickable && !card.marked ? 'opacity-60' : ''}
        ${clickable && !card.marked ? 'hover:bg-gradient-to-br hover:from-blue-50 hover:to-purple-50' : ''}
      `}
    >
      {/* Card Image from Tileset */}
      {showValue && (
        <div 
          className="w-full h-full"
          style={TilesetManager.getCardStyles(card.value, { width: 60, height: 60 })}
        />
      )}

      {/* Card Number Overlay for debugging/fallback */}
      {process.env.NODE_ENV === 'development' && (
        <div className="absolute top-1 left-1 bg-black/70 text-white text-xs px-1 rounded">
          {card.value}
        </div>
      )}
      
      {/* Marked Overlay */}
      {card.marked && (
        <div className="absolute inset-0 bg-gradient-to-br from-[var(--app-accent)] to-[var(--app-accent-hover)] flex items-center justify-center backdrop-blur-sm animate-pulse-once">
          <div className="relative">
            <svg 
              className="w-10 h-10 text-white drop-shadow-2xl animate-bounce-once" 
              fill="currentColor" 
              viewBox="0 0 20 20"
            >
              <path 
                fillRule="evenodd" 
                d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" 
                clipRule="evenodd" 
              />
            </svg>
            <div className="absolute -top-1 -right-1 w-3 h-3 bg-green-400 rounded-full animate-ping"></div>
          </div>
        </div>
      )}

      {/* Hover effect for clickable cards */}
      {!card.marked && clickable && (
        <>
          <div className="absolute inset-0 bg-gradient-to-br from-[var(--app-accent)]/0 via-purple-500/0 to-blue-500/0 hover:from-[var(--app-accent)]/10 hover:via-purple-500/5 hover:to-blue-500/10 transition-all duration-300" />
          <div className="absolute inset-0 opacity-0 hover:opacity-100 transition-opacity duration-300">
            <div className="absolute top-2 right-2 w-2 h-2 bg-[var(--app-accent)] rounded-full animate-pulse"></div>
          </div>
        </>
      )}
      {/* Click ripple effect */}
      {clickable && (
        <div className="absolute inset-0 overflow-hidden rounded-lg">
          <div className="absolute inset-0 transform scale-0 bg-[var(--app-accent)]/20 rounded-full transition-transform duration-300 hover:scale-150 active:scale-100"></div>
        </div>
      )}
    </button>
  );
}

