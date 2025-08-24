"use client";

import { BingoGame } from './BingoGame';
import { SmartContractTester } from './SmartContractTester';
import { BingoDebug } from './BingoDebug';
import { Button } from './DemoComponents';

interface BingoGamePlayProps {
  sessionId: string;
  onBackToLobby: () => void;
}

export function BingoGamePlay({ sessionId, onBackToLobby }: BingoGamePlayProps) {
  const handleGameEnd = (winners: string[]) => {
    console.log(`🏁 Game ended with ${winners.length} winners`);
    console.log(`🏆 Winners:`, winners.map(w => `${w.slice(0, 8)}...${w.slice(-6)}`));
    
    // Show completion message and return to lobby after delay
    setTimeout(() => {
      onBackToLobby();
    }, 10000); // Wait 10 seconds to show final results
  };

  return (
    <div className="space-y-6">
      {/* Header with Back Button */}
      <div className="flex items-center justify-between mb-4">
        <h1 className="text-2xl font-bold text-[var(--app-foreground)]">
          🎯 Bingo Game
        </h1>
        <Button 
          variant="ghost" 
          onClick={onBackToLobby}
          className="text-[var(--app-foreground-muted)]"
        >
          ← Back to Lobby
        </Button>
      </div>

      {/* Game Rules Info */}
      <div className="bg-blue-500/10 border border-blue-500/20 rounded-xl p-4">
        <h3 className="text-blue-400 font-medium mb-2">🎮 Game Rules</h3>
        <div className="text-blue-300 text-sm space-y-1">
          <div>• 24 cards shuffled (1-24) determine the calling order</div>
          <div>• Each player gets 9 random cards from those 24 (3x3 board)</div>
          <div>• Game duration: 60 seconds</div>
          <div>• Cards revealed every 3 seconds</div>
          <div>• Winners determined by completion order</div>
          <div>• Auto-claim prizes at game end</div>
        </div>
      </div>

      {/* Debug & Testing Components */}
      <BingoDebug />
      <SmartContractTester />

      {/* Main Game Component */}
      <BingoGame
        sessionId={sessionId}
        onGameEnd={handleGameEnd}
      />

      {/* Instructions */}
      <div className="bg-[var(--app-card-bg)] rounded-xl p-4 border border-[var(--app-card-border)]">
        <h3 className="text-[var(--app-foreground)] font-medium mb-2">Instructions</h3>
        <ol className="text-[var(--app-foreground-muted)] text-sm space-y-1 list-decimal list-inside">
          <li>Click &quot;Join Game&quot; to receive your 9 random cards</li>
          <li>Click &quot;Start Game&quot; when ready</li>
          <li>Watch as cards are revealed every 3 seconds</li>
          <li>Your matching cards will be marked automatically</li>
          <li>Complete all 9 cards to win!</li>
          <li>Prizes are auto-distributed at the end</li>
        </ol>
      </div>
    </div>
  );
}