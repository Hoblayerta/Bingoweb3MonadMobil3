// Automatic Bingo Host System
import { GameState, BingoGameManager } from './bingo-game';

export interface HostConfig {
  callInterval: number; // milliseconds between calls
  maxCalls: number; // maximum numbers to call (24)
  autoStart: boolean;
  announceWinners: boolean;
}

export interface HostEvent {
  type: 'number_called' | 'winner_found' | 'game_started' | 'game_ended' | 'player_joined';
  data: unknown;
  timestamp: number;
}

export class BingoHost {
  private gameState: GameState;
  private callSequence: number[];
  private intervalId: NodeJS.Timeout | null = null;
  private config: HostConfig;
  private eventCallbacks: ((event: HostEvent) => void)[] = [];
  private isRunning: boolean = false;

  constructor(sessionId: string, config: Partial<HostConfig> = {}) {
    this.gameState = BingoGameManager.initializeGame(sessionId);
    this.callSequence = BingoGameManager.generateCallSequence();
    
    this.config = {
      callInterval: 3000, // 3 seconds between calls
      maxCalls: 24,
      autoStart: false,
      announceWinners: true,
      ...config
    };
  }

  // Add event listener
  addEventListener(callback: (event: HostEvent) => void): void {
    this.eventCallbacks.push(callback);
  }

  // Remove event listener
  removeEventListener(callback: (event: HostEvent) => void): void {
    const index = this.eventCallbacks.indexOf(callback);
    if (index > -1) {
      this.eventCallbacks.splice(index, 1);
    }
  }

  // Emit event to all listeners
  private emitEvent(type: HostEvent['type'], data: unknown): void {
    const event: HostEvent = {
      type,
      data,
      timestamp: Date.now()
    };

    this.eventCallbacks.forEach(callback => {
      try {
        callback(event);
      } catch (error) {
        console.error('Error in event callback:', error);
      }
    });
  }

  // Add player to game with unique session-based board
  addPlayer(playerId: string): boolean {
    const board = BingoGameManager.addSessionPlayer(this.gameState, playerId);
    
    if (board) {
      this.emitEvent('player_joined', {
        playerId,
        board,
        currentPlayers: this.gameState.boards.length,
        maxPlayers: this.gameState.maxPlayers,
        sessionStats: BingoGameManager.getSessionStats(this.gameState.sessionId)
      });

      // Auto-start if max players reached
      if (this.config.autoStart && this.gameState.boards.length >= this.gameState.maxPlayers) {
        this.startGame();
      }

      return true;
    }

    return false;
  }

  // Start the game
  startGame(): boolean {
    if (this.isRunning) {
      return false;
    }

    if (this.gameState.boards.length < 2) {
      throw new Error('Need at least 2 players to start the game');
    }

    this.gameState.isGameActive = true;
    this.isRunning = true;

    this.emitEvent('game_started', {
      sessionId: this.gameState.sessionId,
      players: this.gameState.boards.length,
      callSequence: this.callSequence.slice(0, 5) // Only show first 5 numbers
    });

    // Start calling numbers
    this.startCalling();
    
    return true;
  }

  // Start the automatic number calling
  private startCalling(): void {
    if (this.intervalId) {
      clearInterval(this.intervalId);
    }

    this.intervalId = setInterval(() => {
      this.callNextNumber();
    }, this.config.callInterval);

    // Call first number immediately
    setTimeout(() => this.callNextNumber(), 500);
  }

  // Call the next number
  private callNextNumber(): void {
    if (!this.gameState.isGameActive || !this.isRunning) {
      return;
    }

    const calledNumber = BingoGameManager.callNextNumber(this.gameState, this.callSequence);
    
    if (calledNumber === null) {
      // No more numbers to call
      this.endGame('all_numbers_called');
      return;
    }

    this.emitEvent('number_called', {
      number: calledNumber,
      calledNumbers: [...this.gameState.calledNumbers],
      gameProgress: BingoGameManager.getGameProgress(this.gameState),
      remainingNumbers: BingoGameManager.getRemainingNumbers(this.gameState)
    });

    // Check for new winners
    const newWinners = this.gameState.boards.filter(board => 
      board.isWinner && !this.gameState.winners.includes(board.playerId)
    );

    if (newWinners.length > 0 && this.config.announceWinners) {
      newWinners.forEach(board => {
        if (!this.gameState.winners.includes(board.playerId)) {
          this.gameState.winners.push(board.playerId);
          
          this.emitEvent('winner_found', {
            playerId: board.playerId,
            board: board,
            position: this.gameState.winners.length,
            calledNumber: calledNumber,
            stats: BingoGameManager.getBoardStats(board)
          });
        }
      });
    }

    // Check if we should end the game
    if (this.shouldEndGame()) {
      this.endGame('winners_found');
    }
  }

  // Determine if game should end
  private shouldEndGame(): boolean {
    // End if we have enough winners or called all numbers
    const hasWinners = this.gameState.winners.length > 0;
    const calledAllNumbers = this.gameState.calledNumbers.length >= this.config.maxCalls;
    
    // Could add more sophisticated ending conditions:
    // - End after X winners
    // - End after certain percentage of numbers called
    // - End if all players have winning patterns
    
    return calledAllNumbers || (hasWinners && this.gameState.calledNumbers.length >= 10);
  }

  // End the game
  endGame(reason: 'winners_found' | 'all_numbers_called' | 'manual' | 'timeout'): void {
    if (!this.isRunning) {
      return;
    }

    this.isRunning = false;
    this.gameState.isGameActive = false;

    if (this.intervalId) {
      clearInterval(this.intervalId);
      this.intervalId = null;
    }

    // Final winner check
    this.gameState.boards.forEach(board => {
      if (BingoGameManager.checkWinningPattern(board) && !this.gameState.winners.includes(board.playerId)) {
        this.gameState.winners.push(board.playerId);
      }
    });

    this.emitEvent('game_ended', {
      reason,
      winners: this.gameState.winners,
      totalNumbers: this.gameState.calledNumbers.length,
      gameProgress: BingoGameManager.getGameProgress(this.gameState),
      finalStats: this.getFinalGameStats()
    });
  }

  // Pause the game
  pauseGame(): void {
    if (this.intervalId) {
      clearInterval(this.intervalId);
      this.intervalId = null;
    }
  }

  // Resume the game
  resumeGame(): void {
    if (this.gameState.isGameActive && this.isRunning) {
      this.startCalling();
    }
  }

  // Get current game state
  getGameState(): GameState {
    return { ...this.gameState };
  }

  // Get final game statistics
  private getFinalGameStats(): {
    totalPlayers: number;
    totalWinners: number;
    numbersCalled: number;
    totalPossibleNumbers: number;
    winnerStats: { playerId: string; stats: { totalCards: number; markedCards: number; percentage: number } }[];
    averageMarkedCards: number;
  } {
    const winnerBoards = this.gameState.boards.filter(board => board.isWinner);
    // const nonWinnerBoards = this.gameState.boards.filter(board => !board.isWinner);

    return {
      totalPlayers: this.gameState.boards.length,
      totalWinners: this.gameState.winners.length,
      numbersCalled: this.gameState.calledNumbers.length,
      totalPossibleNumbers: this.config.maxCalls,
      winnerStats: winnerBoards.map(board => ({
        playerId: board.playerId,
        stats: BingoGameManager.getBoardStats(board)
      })),
      averageMarkedCards: this.gameState.boards.reduce((sum, board) => {
        return sum + BingoGameManager.getBoardStats(board).markedCards;
      }, 0) / this.gameState.boards.length
    };
  }

  // Manual number call (for testing or manual mode)
  manualCallNumber(number: number): boolean {
    if (!this.gameState.isGameActive || this.gameState.calledNumbers.includes(number)) {
      return false;
    }

    // Pause auto calling
    this.pauseGame();

    // Manually add the number to sequence and call it
    const currentIndex = this.gameState.calledNumbers.length;
    this.callSequence[currentIndex] = number;
    
    this.callNextNumber();
    return true;
  }

  // Get call history
  getCallHistory(): { number: number; timestamp: number }[] {
    return this.gameState.calledNumbers.map((number, index) => ({
      number,
      timestamp: Date.now() - ((this.gameState.calledNumbers.length - index - 1) * this.config.callInterval)
    }));
  }

  // Check if player can join
  canPlayerJoin(): boolean {
    return !this.gameState.isGameActive && 
           this.gameState.boards.length < this.gameState.maxPlayers;
  }

  // Update host configuration
  updateConfig(newConfig: Partial<HostConfig>): void {
    this.config = { ...this.config, ...newConfig };
  }

  // Cleanup
  destroy(): void {
    this.endGame('manual');
    this.eventCallbacks = [];
    
    // Clean up session data to prevent memory leaks
    BingoGameManager.cleanupSession(this.gameState.sessionId);
  }
}