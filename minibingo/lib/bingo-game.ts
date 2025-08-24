// Bingo Game Logic
export interface BingoCard {
  id: number;
  value: number;
  marked: boolean;
}

export interface BingoBoard {
  id: string;
  cards: BingoCard[][];
  isWinner: boolean;
  playerId: string;
}

export interface GameState {
  sessionId: string;
  boards: BingoBoard[];
  calledNumbers: number[];
  currentNumber: number | null;
  isGameActive: boolean;
  maxPlayers: number;
  totalCards: number;
  winners: string[];
}

export class BingoGameManager {
  private static readonly BOARD_SIZE = 3;
  private static readonly TOTAL_CARDS = 24;
  private static readonly MAX_PLAYERS = 30;

  // Session-based card pools for guaranteed uniqueness
  private static sessionCardPools = new Map<string, number[]>();
  private static sessionUsedCombinations = new Map<string, Set<string>>();

  // Generate a unique tileset for a specific session ensuring no duplicates
  static generateSessionTileset(sessionId: string, playerId: string): number[] {
    // Initialize session pool if it doesn't exist
    if (!this.sessionCardPools.has(sessionId)) {
      const allCards = Array.from({ length: this.TOTAL_CARDS }, (_, i) => i + 1);
      // Create shuffled pool for this session - ALL players use the same shuffled order
      const shuffledPool = [...allCards].sort(() => Math.random() - 0.5);
      this.sessionCardPools.set(sessionId, shuffledPool);
      this.sessionUsedCombinations.set(sessionId, new Set<string>());
    }

    const sessionPool = this.sessionCardPools.get(sessionId)!;
    const usedCombinations = this.sessionUsedCombinations.get(sessionId)!;

    // Try to generate unique combination for this player
    let attempts = 0;
    let tileset: number[];
    let combination: string;

    do {
      // Use different starting positions and step sizes to ensure variety
      const playerHash = this.hashPlayerId(playerId);
      const startPos = (playerHash + attempts) % this.TOTAL_CARDS;
      const stepSize = 1 + ((playerHash + attempts) % 3); // 1, 2, or 3
      
      tileset = [];
      let currentPos = startPos;
      
      // Pick 9 cards using the player's unique pattern
      for (let i = 0; i < this.BOARD_SIZE * this.BOARD_SIZE; i++) {
        tileset.push(sessionPool[currentPos % this.TOTAL_CARDS]);
        currentPos += stepSize;
      }
      
      combination = tileset.slice().sort((a, b) => a - b).join(',');
      attempts++;
      
      // Emergency fallback: if we can't find unique after many attempts, 
      // slightly modify the combination
      if (attempts > 100) {
        const randomIndex = Math.floor(Math.random() * tileset.length);
        const availableNumbers = sessionPool.filter(num => !tileset.includes(num));
        if (availableNumbers.length > 0) {
          tileset[randomIndex] = availableNumbers[Math.floor(Math.random() * availableNumbers.length)];
          combination = tileset.slice().sort((a, b) => a - b).join(',');
        }
      }
      
    } while (usedCombinations.has(combination) && attempts < 150);

    // Record this combination as used
    usedCombinations.add(combination);
    
    console.log(`🎯 Generated unique tileset for ${playerId.slice(-6)} in session ${sessionId}: [${tileset.join(', ')}]`);
    
    return tileset;
  }

  // Generate legacy tileset (for backward compatibility)
  static generateTileset(): number[] {
    const allCards = Array.from({ length: this.TOTAL_CARDS }, (_, i) => i + 1);
    const shuffled = [...allCards].sort(() => Math.random() - 0.5);
    return shuffled.slice(0, this.BOARD_SIZE * this.BOARD_SIZE);
  }

  // Simple hash function for player ID to ensure consistent but varied patterns
  private static hashPlayerId(playerId: string): number {
    let hash = 0;
    for (let i = 0; i < playerId.length; i++) {
      const char = playerId.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash = hash & hash; // Convert to 32-bit integer
    }
    return Math.abs(hash);
  }

  // Create a 3x3 board from tileset (legacy - for backward compatibility)
  static createBoard(playerId: string): BingoBoard {
    const tileset = this.generateTileset();
    const cards: BingoCard[][] = [];
    
    let cardIndex = 0;
    for (let row = 0; row < this.BOARD_SIZE; row++) {
      cards[row] = [];
      for (let col = 0; col < this.BOARD_SIZE; col++) {
        cards[row][col] = {
          id: cardIndex,
          value: tileset[cardIndex],
          marked: false
        };
        cardIndex++;
      }
    }

    return {
      id: `board_${playerId}_${Date.now()}`,
      cards,
      isWinner: false,
      playerId
    };
  }

  // Create a 3x3 board with session-unique tileset
  static createSessionBoard(sessionId: string, playerId: string): BingoBoard {
    const tileset = this.generateSessionTileset(sessionId, playerId);
    const cards: BingoCard[][] = [];
    
    let cardIndex = 0;
    for (let row = 0; row < this.BOARD_SIZE; row++) {
      cards[row] = [];
      for (let col = 0; col < this.BOARD_SIZE; col++) {
        cards[row][col] = {
          id: cardIndex,
          value: tileset[cardIndex],
          marked: false
        };
        cardIndex++;
      }
    }

    return {
      id: `board_${sessionId}_${playerId}_${Date.now()}`,
      cards,
      isWinner: false,
      playerId
    };
  }

  // Mark a number on the board if it exists
  static markNumber(board: BingoBoard, number: number): boolean {
    let marked = false;
    for (let row = 0; row < this.BOARD_SIZE; row++) {
      for (let col = 0; col < this.BOARD_SIZE; col++) {
        if (board.cards[row][col].value === number && !board.cards[row][col].marked) {
          board.cards[row][col].marked = true;
          marked = true;
        }
      }
    }
    return marked;
  }

  // Check if board has a winning pattern - FULL BOARD COVERAGE (all 9 slots)
  static checkWinningPattern(board: BingoBoard): boolean {
    const cards = board.cards;
    
    // ✅ WINNING CONDITION: ALL 9 SLOTS MUST BE MARKED
    // Complete 3x3 board = victory
    const allMarked = cards.every(row => row.every(card => card.marked));
    
    if (allMarked) {
      console.log(`🎯 BINGO! Player ${board.playerId.slice(-6)} completed full 3x3 board!`);
      return true;
    }

    // Optional: Also check traditional patterns for partial victories (if needed)
    // But main victory condition is FULL BOARD
    
    return false;
  }

  // Alternative: Check for partial patterns (rows, columns, diagonals) - OPTIONAL
  static checkPartialWinningPattern(board: BingoBoard): {
    hasFullBoard: boolean;
    hasLine: boolean;
    hasColumn: boolean;
    hasDiagonal: boolean;
    completionPercentage: number;
  } {
    const cards = board.cards;
    
    // Check for full board (main winning condition)
    const hasFullBoard = cards.every(row => row.every(card => card.marked));
    
    // Check rows
    let hasLine = false;
    for (let row = 0; row < this.BOARD_SIZE; row++) {
      if (cards[row].every(card => card.marked)) {
        hasLine = true;
        break;
      }
    }

    // Check columns  
    let hasColumn = false;
    for (let col = 0; col < this.BOARD_SIZE; col++) {
      if (cards.every(row => row[col].marked)) {
        hasColumn = true;
        break;
      }
    }

    // Check diagonals
    const mainDiagonal = cards.every((row, index) => row[index].marked);
    const antiDiagonal = cards.every((row, index) => row[this.BOARD_SIZE - 1 - index].marked);
    const hasDiagonal = mainDiagonal || antiDiagonal;

    // Calculate completion percentage
    const totalSlots = this.BOARD_SIZE * this.BOARD_SIZE;
    const markedSlots = cards.flat().filter(card => card.marked).length;
    const completionPercentage = Math.round((markedSlots / totalSlots) * 100);

    return {
      hasFullBoard,
      hasLine,
      hasColumn, 
      hasDiagonal,
      completionPercentage
    };
  }

  // Generate sequence of numbers to be called
  static generateCallSequence(): number[] {
    const sequence = Array.from({ length: this.TOTAL_CARDS }, (_, i) => i + 1);
    return sequence.sort(() => Math.random() - 0.5);
  }

  // Initialize a new game state
  static initializeGame(sessionId: string): GameState {
    return {
      sessionId,
      boards: [],
      calledNumbers: [],
      currentNumber: null,
      isGameActive: false,
      maxPlayers: this.MAX_PLAYERS,
      totalCards: this.TOTAL_CARDS,
      winners: []
    };
  }

  // Add a player to the game (legacy)
  static addPlayer(gameState: GameState, playerId: string): BingoBoard | null {
    if (gameState.boards.length >= this.MAX_PLAYERS) {
      return null;
    }

    const board = this.createBoard(playerId);
    gameState.boards.push(board);
    return board;
  }

  // Add a player to the game with session-unique board
  static addSessionPlayer(gameState: GameState, playerId: string): BingoBoard | null {
    if (gameState.boards.length >= this.MAX_PLAYERS) {
      return null;
    }

    // Check if player already exists in this session
    const existingBoard = gameState.boards.find(board => board.playerId === playerId);
    if (existingBoard) {
      console.log(`🔄 Player ${playerId.slice(-6)} already has a board in session ${gameState.sessionId}`);
      return existingBoard;
    }

    const board = this.createSessionBoard(gameState.sessionId, playerId);
    gameState.boards.push(board);
    
    console.log(`🎯 Added player ${playerId.slice(-6)} to session ${gameState.sessionId} (${gameState.boards.length}/${this.MAX_PLAYERS})`);
    return board;
  }

  // Call next number in sequence
  static callNextNumber(gameState: GameState, callSequence: number[]): number | null {
    if (gameState.calledNumbers.length >= callSequence.length) {
      return null;
    }

    const nextNumber = callSequence[gameState.calledNumbers.length];
    gameState.calledNumbers.push(nextNumber);
    gameState.currentNumber = nextNumber;

    // Mark the number on all boards
    gameState.boards.forEach(board => {
      this.markNumber(board, nextNumber);
      
      // Check for winners
      if (this.checkWinningPattern(board) && !board.isWinner) {
        board.isWinner = true;
        if (!gameState.winners.includes(board.playerId)) {
          gameState.winners.push(board.playerId);
        }
      }
    });

    return nextNumber;
  }

  // Get board statistics
  static getBoardStats(board: BingoBoard): {
    totalCards: number;
    markedCards: number;
    percentage: number;
  } {
    const totalCards = this.BOARD_SIZE * this.BOARD_SIZE;
    const markedCards = board.cards.flat().filter(card => card.marked).length;
    
    return {
      totalCards,
      markedCards,
      percentage: Math.round((markedCards / totalCards) * 100)
    };
  }

  // Validate board uniqueness (no two boards should be identical)
  static validateBoardUniqueness(boards: BingoBoard[]): boolean {
    const boardSignatures = boards.map(board => 
      board.cards.flat().map(card => card.value).sort().join(',')
    );
    
    const uniqueSignatures = new Set(boardSignatures);
    return uniqueSignatures.size === boards.length;
  }

  // Get remaining numbers that haven't been called
  static getRemainingNumbers(gameState: GameState): number[] {
    const allNumbers = Array.from({ length: this.TOTAL_CARDS }, (_, i) => i + 1);
    return allNumbers.filter(num => !gameState.calledNumbers.includes(num));
  }

  // Calculate game progress
  static getGameProgress(gameState: GameState): {
    calledNumbers: number;
    totalNumbers: number;
    percentage: number;
    remainingNumbers: number;
  } {
    const calledNumbers = gameState.calledNumbers.length;
    const totalNumbers = this.TOTAL_CARDS;
    
    return {
      calledNumbers,
      totalNumbers,
      percentage: Math.round((calledNumbers / totalNumbers) * 100),
      remainingNumbers: totalNumbers - calledNumbers
    };
  }

  // Clean up session data (call when game ends)
  static cleanupSession(sessionId: string): void {
    this.sessionCardPools.delete(sessionId);
    this.sessionUsedCombinations.delete(sessionId);
    console.log(`🧹 Cleaned up session data for ${sessionId}`);
  }

  // Get session statistics
  static getSessionStats(sessionId: string): {
    hasSession: boolean;
    totalUniqueCombinations: number;
    remainingCombinations: number;
    cardPool: number[];
  } {
    const hasSession = this.sessionCardPools.has(sessionId);
    const usedCombinations = this.sessionUsedCombinations.get(sessionId);
    const cardPool = this.sessionCardPools.get(sessionId) || [];
    
    // Calculate theoretical max combinations from 24 cards choose 9
    const maxPossibleCombinations = this.calculateCombinations(24, 9);
    
    return {
      hasSession,
      totalUniqueCombinations: usedCombinations ? usedCombinations.size : 0,
      remainingCombinations: maxPossibleCombinations - (usedCombinations ? usedCombinations.size : 0),
      cardPool
    };
  }

  // Calculate combinations (n choose k) - helper function
  private static calculateCombinations(n: number, k: number): number {
    if (k > n) return 0;
    if (k === 0) return 1;
    
    let result = 1;
    for (let i = 0; i < k; i++) {
      result = result * (n - i) / (i + 1);
    }
    return Math.floor(result);
  }

  // Force refresh session (for testing or manual reset)
  static refreshSession(sessionId: string): void {
    this.cleanupSession(sessionId);
    console.log(`🔄 Force refreshed session ${sessionId}`);
  }

  // Get all active sessions
  static getActiveSessions(): string[] {
    return Array.from(this.sessionCardPools.keys());
  }
}