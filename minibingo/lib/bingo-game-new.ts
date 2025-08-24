/**
 * NEW BINGO GAME LOGIC - Updated System
 * 
 * Game Rules:
 * - 24 cards shuffled (1-24) determine the calling order
 * - Each player gets 9 cards from those 24 (3x3 board)
 * - Game duration: 60 seconds
 * - Card reveal interval: 60s / 24 cards = 2.3s per card
 * - Winners determined by completion order during the 60 seconds
 * - Auto-claim at end of game
 */

export interface BingoCard {
  value: number;
  marked: boolean;
  position: { row: number; col: number };
}

export interface BingoBoard {
  id: string;
  playerId: string;
  cards: BingoCard[][];
  isWinner: boolean;
  completionOrder?: number; // 1st, 2nd, 3rd place etc
  completionTime?: number; // Timestamp when completed
  assignedCards: number[]; // The 9 cards assigned to this player
}

export interface GameState {
  sessionId: string;
  shuffledSequence: number[]; // The 24 cards in calling order (1-24)
  currentCardIndex: number; // Which card in the sequence is being shown
  currentCard: number | null; // Current card being displayed
  calledCards: number[]; // Cards that have been called so far
  boards: BingoBoard[];
  maxPlayers: number;
  gameStatus: 'waiting' | 'active' | 'completed';
  startTime?: number;
  endTime?: number;
  winners: string[]; // Player IDs in winning order
  gameSettings: {
    gameDuration: number; // 60 seconds
    cardInterval: number; // 2.3 seconds
    totalCards: number; // 24
    boardSize: number; // 9 (3x3)
  };
}

export class BingoGameNew {
  private gameState: GameState;
  private gameTimer?: NodeJS.Timeout;
  private cardTimer?: NodeJS.Timeout;

  constructor(sessionId: string) {
    this.gameState = {
      sessionId,
      shuffledSequence: this.shuffleCards(),
      currentCardIndex: -1,
      currentCard: null,
      calledCards: [],
      boards: [],
      maxPlayers: 30,
      gameStatus: 'waiting',
      winners: [],
      gameSettings: {
        gameDuration: 60000, // 60 seconds in ms
        cardInterval: 2300, // 2.3 seconds in ms
        totalCards: 24,
        boardSize: 9
      }
    };

    console.log(`🎮 NEW BINGO GAME: ${sessionId}`);
    console.log(`🔀 Shuffled sequence: [${this.gameState.shuffledSequence.join(', ')}]`);
  }

  // Shuffle the 24 cards to create the calling sequence
  private shuffleCards(): number[] {
    const cards = Array.from({ length: 24 }, (_, i) => i + 1);
    
    // Fisher-Yates shuffle algorithm
    for (let i = cards.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [cards[i], cards[j]] = [cards[j], cards[i]];
    }
    
    return cards;
  }

  // Assign 9 random cards from the 24 to a new player
  addPlayer(playerId: string): BingoBoard | null {
    if (this.gameState.boards.length >= this.gameState.maxPlayers) {
      return null;
    }

    if (this.gameState.gameStatus !== 'waiting') {
      return null;
    }

    // Check if player already exists
    if (this.gameState.boards.find(board => board.playerId === playerId)) {
      return null;
    }

    // Assign 9 random cards from 1-24 for this player
    const assignedCards = this.assignRandomCards();
    
    // Create 3x3 board with assigned cards
    const cards: BingoCard[][] = [];
    let cardIndex = 0;

    for (let row = 0; row < 3; row++) {
      cards[row] = [];
      for (let col = 0; col < 3; col++) {
        cards[row][col] = {
          value: assignedCards[cardIndex],
          marked: false,
          position: { row, col }
        };
        cardIndex++;
      }
    }

    const board: BingoBoard = {
      id: `board_${Date.now()}_${Math.random()}`,
      playerId,
      cards,
      isWinner: false,
      assignedCards
    };

    this.gameState.boards.push(board);
    
    console.log(`👤 Player ${playerId.slice(-6)} joined with cards: [${assignedCards.join(', ')}]`);
    
    return board;
  }

  // Assign 9 random cards from 1-24 to a player
  private assignRandomCards(): number[] {
    const availableCards = Array.from({ length: 24 }, (_, i) => i + 1);
    const assignedCards: number[] = [];

    // Select 9 random cards
    for (let i = 0; i < 9; i++) {
      const randomIndex = Math.floor(Math.random() * availableCards.length);
      assignedCards.push(availableCards.splice(randomIndex, 1)[0]);
    }

    return assignedCards.sort((a, b) => a - b);
  }

  // Start the 60-second game
  startGame(): boolean {
    if (this.gameState.gameStatus !== 'waiting' || this.gameState.boards.length < 1) {
      return false;
    }

    this.gameState.gameStatus = 'active';
    this.gameState.startTime = Date.now();
    this.gameState.currentCardIndex = -1;

    console.log(`🚀 GAME STARTED! Duration: ${this.gameState.gameSettings.gameDuration}ms`);
    console.log(`⏱️ Cards will be revealed every ${this.gameState.gameSettings.cardInterval}ms`);
    console.log(`🎯 Players: ${this.gameState.boards.length}`);

    // Start revealing cards every 2.3 seconds
    this.startCardReveal();

    // Set game end timer (60 seconds)
    this.gameTimer = setTimeout(() => {
      this.endGame();
    }, this.gameState.gameSettings.gameDuration);

    return true;
  }

  // Start revealing cards at 2.3 second intervals
  private startCardReveal(): void {
    this.cardTimer = setInterval(() => {
      this.revealNextCard();
    }, this.gameState.gameSettings.cardInterval);

    // Reveal first card immediately
    setTimeout(() => {
      this.revealNextCard();
    }, 500); // Small delay to let UI render
  }

  // Reveal the next card in the shuffled sequence
  private revealNextCard(): void {
    if (this.gameState.currentCardIndex >= this.gameState.shuffledSequence.length - 1) {
      return; // All cards revealed
    }

    this.gameState.currentCardIndex++;
    const nextCard = this.gameState.shuffledSequence[this.gameState.currentCardIndex];
    
    this.gameState.currentCard = nextCard;
    this.gameState.calledCards.push(nextCard);

    console.log(`🎴 Card revealed: #${nextCard} (${this.gameState.currentCardIndex + 1}/24)`);

    // Mark this card on all player boards that have it
    this.markCardOnAllBoards(nextCard);

    // Check for winners after each card
    this.checkForNewWinners();
  }

  // Mark a card as called on all boards that contain it
  private markCardOnAllBoards(cardNumber: number): void {
    this.gameState.boards.forEach(board => {
      if (board.isWinner) return; // Skip if already won

      // Check if this board has this card
      if (board.assignedCards.includes(cardNumber)) {
        // Find and mark the card
        for (let row = 0; row < 3; row++) {
          for (let col = 0; col < 3; col++) {
            if (board.cards[row][col].value === cardNumber) {
              board.cards[row][col].marked = true;
              console.log(`✅ Marked card ${cardNumber} for player ${board.playerId.slice(-6)}`);
              return;
            }
          }
        }
      }
    });
  }

  // Check for players who completed their 3x3 board
  private checkForNewWinners(): void {
    this.gameState.boards.forEach(board => {
      if (board.isWinner) return; // Already a winner

      // Check if all 9 cards are marked
      const allMarked = board.cards.every(row => 
        row.every(card => card.marked)
      );

      if (allMarked) {
        // New winner!
        board.isWinner = true;
        board.completionTime = Date.now();
        board.completionOrder = this.gameState.winners.length + 1;
        
        this.gameState.winners.push(board.playerId);

        console.log(`🏆 WINNER #${board.completionOrder}: Player ${board.playerId.slice(-6)}`);
        console.log(`⏱️ Completion time: ${((board.completionTime - (this.gameState.startTime || 0)) / 1000).toFixed(2)}s`);
      }
    });
  }

  // End the game (called after 60 seconds)
  private endGame(): void {
    if (this.gameState.gameStatus !== 'active') return;

    this.gameState.gameStatus = 'completed';
    this.gameState.endTime = Date.now();

    // Clear timers
    if (this.cardTimer) {
      clearInterval(this.cardTimer);
    }
    if (this.gameTimer) {
      clearTimeout(this.gameTimer);
    }

    console.log(`🏁 GAME ENDED!`);
    console.log(`🏆 Total winners: ${this.gameState.winners.length}`);
    console.log(`📊 Final stats: ${this.gameState.calledCards.length}/24 cards revealed`);

    // Final winner check for any completed boards
    this.checkForNewWinners();
  }

  // Get current game state
  getGameState(): GameState {
    return { ...this.gameState };
  }

  // Get a specific player's board
  getPlayerBoard(playerId: string): BingoBoard | null {
    return this.gameState.boards.find(board => board.playerId === playerId) || null;
  }

  // Get winner rankings
  getWinnerRankings(): Array<{ playerId: string; position: number; completionTime: number }> {
    return this.gameState.boards
      .filter(board => board.isWinner && board.completionOrder && board.completionTime)
      .sort((a, b) => (a.completionOrder || 0) - (b.completionOrder || 0))
      .map(board => ({
        playerId: board.playerId,
        position: board.completionOrder!,
        completionTime: board.completionTime!
      }));
  }

  // Get game progress (for UI)
  getGameProgress(): {
    timeRemaining: number;
    cardsRevealed: number;
    totalCards: number;
    currentCard: number | null;
    nextCardIn: number;
  } {
    const now = Date.now();
    const startTime = this.gameState.startTime || now;
    const elapsed = now - startTime;
    const timeRemaining = Math.max(0, this.gameState.gameSettings.gameDuration - elapsed);
    
    // Calculate time until next card
    const timeSinceLastCard = elapsed % this.gameState.gameSettings.cardInterval;
    const nextCardIn = this.gameState.gameSettings.cardInterval - timeSinceLastCard;

    return {
      timeRemaining,
      cardsRevealed: this.gameState.calledCards.length,
      totalCards: this.gameState.gameSettings.totalCards,
      currentCard: this.gameState.currentCard,
      nextCardIn: this.gameState.gameStatus === 'active' ? nextCardIn : 0
    };
  }

  // Clean up timers
  destroy(): void {
    if (this.cardTimer) {
      clearInterval(this.cardTimer);
    }
    if (this.gameTimer) {
      clearTimeout(this.gameTimer);
    }
  }
}