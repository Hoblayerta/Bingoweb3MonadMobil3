"use client";

import { useState, useEffect, useCallback } from 'react';
import { useAccount } from 'wagmi';
import { BingoHost, HostEvent } from '../../lib/bingo-host';
import { BingoBoard as IBingoBoard, GameState } from '../../lib/bingo-game';
import { BingoBoard } from './BingoBoard';
import { CalledNumber } from './CalledNumber';
import { Button } from './DemoComponents';
import { useBingoContract } from '../hooks/useBingoContract';

interface BingoGameProps {
  sessionId: string;
  onGameEnd?: (winners: string[]) => void;
}

export function BingoGame({ sessionId, onGameEnd }: BingoGameProps) {
  const { address } = useAccount();
  const { registerWinner, finishGame, startGame: startGameContract, isLoading } = useBingoContract();
  const [host, setHost] = useState<BingoHost | null>(null);
  const [gameState, setGameState] = useState<GameState | null>(null);
  const [currentNumber, setCurrentNumber] = useState<number | null>(null);
  const [calledNumbers, setCalledNumbers] = useState<number[]>([]);
  const [playerBoard, setPlayerBoard] = useState<IBingoBoard | null>(null);
  const [isGameStarted, setIsGameStarted] = useState(false);
  const [winners, setWinners] = useState<string[]>([]);
  const [gameEvents, setGameEvents] = useState<HostEvent[]>([]);
  const [isDistributingPrizes, setIsDistributingPrizes] = useState(false);

  // Initialize host
  useEffect(() => {
    const bingoHost = new BingoHost(sessionId, {
      callInterval: 3000, // 3 seconds between calls
      maxCalls: 24,
      autoStart: false,
      announceWinners: true
    });

    setHost(bingoHost);
    setGameState(bingoHost.getGameState());

    console.log(`🎮 Initialized BingoHost for session ${sessionId} with unique card shuffling`);

    return () => {
      bingoHost.destroy();
    };
  }, [sessionId]);

  // Handle prize distribution when game ends
  const handlePrizeDistribution = useCallback(async (winnersList: string[]) => {
    if (!winnersList.length || isDistributingPrizes) return;
    
    setIsDistributingPrizes(true);
    
    try {
      console.log(`💰 SMART CONTRACT PRIZE DISTRIBUTION`);
      console.log(`🎯 Session: ${sessionId}`);
      console.log(`🏆 Winners: ${winnersList.length}`);
      console.log(`👥 Winner addresses:`, winnersList.map(w => `${w.slice(0, 8)}...${w.slice(-6)}`));
      
      // 🚀 CALL SMART CONTRACT TO FINISH GAME AND DISTRIBUTE PRIZES
      try {
        console.log(`📡 Calling finishSessionAndDistribute on smart contract...`);
        const tx = await finishGame(parseInt(sessionId));
        console.log(`✅ Prize distribution transaction sent: ${tx}`);
        console.log(`🔗 Transaction hash: ${tx}`);
        console.log(`💎 Automatic prize distribution via Pareto principle (80% to top 30%)`);
        
        // Show distribution preview
        winnersList.forEach((winner, index) => {
          const position = index + 1;
          const isTopWinner = position <= Math.ceil(winnersList.length * 0.3); // Top 30%
          const prizeShare = isTopWinner
            ? (80 / Math.ceil(winnersList.length * 0.3))
            : (20 / Math.floor(winnersList.length * 0.7));
          
          console.log(`🏆 Winner #${position}: ${winner.slice(-6)} - ${prizeShare.toFixed(2)}% of prize pool ${isTopWinner ? '👑' : ''}`);
        });
        
      } catch (contractError) {
        console.error('⚠️ Smart contract distribution failed:', contractError);
        console.log('🔄 Attempting fallback prize distribution...');
        
        // Fallback: Try to call individual registerWinner calls if batch distribution fails
        for (const [index, winner] of winnersList.entries()) {
          try {
            console.log(`🔄 Fallback: Registering winner ${index + 1}/${winnersList.length}: ${winner.slice(-6)}`);
            await registerWinner(parseInt(sessionId), winner as `0x${string}`);
          } catch (fallbackError) {
            console.error(`❌ Failed to register winner ${winner.slice(-6)}:`, fallbackError);
          }
        }
      }
      
    } catch (error) {
      console.error('❌ Error during prize distribution:', error);
    } finally {
      setIsDistributingPrizes(false);
    }
  }, [sessionId, finishGame, registerWinner, isDistributingPrizes]);

  // Setup event listeners
  useEffect(() => {
    if (!host) return;

    const handleEvent = (event: HostEvent) => {
      setGameEvents(prev => [...prev.slice(-19), event]); // Keep last 20 events

      switch (event.type) {
        case 'number_called':
          {
            const data = event.data as { number: number; calledNumbers: number[] };
            setCurrentNumber(data.number);
            setCalledNumbers(data.calledNumbers);
          }
          break;
        case 'winner_found':
          {
            const data = event.data as { playerId: string; position: number; stats: unknown; board: unknown };
            setWinners(prev => [...prev, data.playerId]);
            
            console.log(`🎯 WINNER FOUND! Player ${data.playerId.slice(-6)} completed 3x3 board!`);
            console.log(`📊 Winner stats:`, data.stats);
            console.log(`🏆 Position: ${data.position}`);
            
            // Register winner on smart contract immediately
            if (!isLoading && address) {
              try {
                console.log(`💎 Registering winner ${data.playerId.slice(-6)} in blockchain...`);
                registerWinner(parseInt(sessionId), data.playerId as `0x${string}`);
              } catch (error) {
                console.error('❌ Error registering winner on contract:', error);
              }
            }
          }
          break;
        case 'game_started':
          setIsGameStarted(true);
          break;
        case 'game_ended':
          {
            const data = event.data as { winners: string[]; reason: string; finalStats: unknown };
            setIsGameStarted(false);
            
            console.log(`🏁 GAME ENDED! Reason: ${data.reason}`);
            console.log(`🏆 Final Winners: ${data.winners.length} players`);
            console.log(`📊 Final Stats:`, data.finalStats);
            
            // Handle prize distribution IMMEDIATELY when game ends
            if (data.winners.length > 0) {
              console.log(`💰 Starting automatic prize distribution for ${data.winners.length} winners...`);
              handlePrizeDistribution(data.winners);
            } else {
              console.log(`😔 No winners found - no prizes to distribute`);
            }
            
            onGameEnd?.(data.winners);
          }
          break;
        case 'player_joined':
          {
            const data = event.data as {
              playerId: string;
              board: IBingoBoard;
              currentPlayers: number;
              maxPlayers: number;
              sessionStats?: { totalUniqueCombinations: number };
            };
            
            if (data.playerId === address) {
              setPlayerBoard(data.board);
              console.log(`🎯 Received unique board for wallet ${address?.slice(-6)}:`,
                data.board.cards.flat().map(c => c.value));
            }
            
            // Log session stats for debugging
            if (data.sessionStats) {
              console.log(`📊 Session stats: ${data.sessionStats.totalUniqueCombinations} unique boards generated`);
            }
          }
          break;
      }

      // Update game state
      setGameState(host.getGameState());
    };

    host.addEventListener(handleEvent);
    return () => host.removeEventListener(handleEvent);
  }, [host, address, onGameEnd, isLoading, registerWinner, sessionId, handlePrizeDistribution]);


  // Join game
  const joinGame = useCallback(() => {
    if (!host || !address || playerBoard) return;
    
    const success = host.addPlayer(address);
    if (!success) {
      alert('Could not join game. Game might be full or already started.');
    }
  }, [host, address, playerBoard]);

  // Start game
  const startGame = useCallback(async () => {
    if (!host || !address) return;
    
    try {
      console.log(`🎮 Starting bingo game for session ${sessionId}...`);
      
      // 1. First call the smart contract to start the session officially
      try {
        console.log(`📡 Calling smart contract startSession...`);
        await startGameContract(parseInt(sessionId));
        console.log(`✅ Smart contract session started successfully`);
      } catch (contractError) {
        console.warn(`⚠️ Smart contract start failed, continuing with game engine:`, contractError);
      }
      
      // 2. Then start the local game engine (BingoHost)
      console.log(`🎯 Starting local game engine...`);
      host.startGame();
      console.log(`🚀 Bingo game started! Numbers will be called every 3 seconds`);
      
    } catch (error) {
      console.error('❌ Error starting game:', error);
      alert(error instanceof Error ? error.message : 'Could not start game');
    }
  }, [host, address, sessionId, startGameContract]);

  if (!gameState) {
    return <div className="text-center py-8">Loading game...</div>;
  }

  return (
    <div className="max-w-4xl mx-auto p-4 space-y-6">
      {/* Game Header */}
      <div className="bg-[var(--app-card-bg)] rounded-xl p-6 border border-[var(--app-card-border)]">
        <div className="flex justify-between items-center mb-4">
          <h1 className="text-2xl font-bold text-[var(--app-foreground)]">
            Mini Bingo - Session {sessionId.slice(-6)}
          </h1>
          <div className="text-right">
            <div className="text-sm text-[var(--app-foreground-muted)]">
              Players: {gameState.boards.length}/{gameState.maxPlayers}
            </div>
            {isGameStarted && (
              <div className="text-sm text-[var(--app-foreground-muted)]">
                Numbers called: {calledNumbers.length}/{gameState.totalCards}
              </div>
            )}
          </div>
        </div>

        {/* Current Number Display */}
        {isGameStarted && currentNumber && (
          <div className="text-center py-6">
            <div className="text-sm text-[var(--app-foreground-muted)] mb-4">Current Number</div>
            <div className="flex justify-center mb-2">
              <CalledNumber number={currentNumber} isCurrentNumber={true} size="lg" />
            </div>
            <div className="text-2xl font-bold text-[var(--app-accent)]">
              Card #{currentNumber}
            </div>
          </div>
        )}

        {/* Game Controls */}
        <div className="flex justify-center space-x-4">
          {!playerBoard && !isGameStarted && address && (
            <Button 
              onClick={joinGame} 
              variant="web3"
              loading={isLoading}
              loadingText="Joining..."
              size="lg"
            >
              🎯 Join Game
            </Button>
          )}
          
          {gameState.boards.length >= 2 && !isGameStarted && (
            <Button 
              onClick={startGame} 
              variant="success"
              loading={isLoading}
              loadingText="Starting..."
              size="lg"
            >
              🚀 Start Game ({gameState.boards.length} players)
            </Button>
          )}

          {isGameStarted && (
            <div className="flex items-center space-x-2 text-sm text-[var(--app-foreground-muted)]">
              <div className="w-3 h-3 bg-green-500 rounded-full animate-pulse"></div>
              <span>Game in progress...</span>
            </div>
          )}
        </div>
      </div>

      {/* Called Numbers History */}
      {isGameStarted && calledNumbers.length > 0 && (
        <div className="bg-[var(--app-card-bg)] rounded-xl p-4 border border-[var(--app-card-border)]">
          <h3 className="text-lg font-medium text-[var(--app-foreground)] mb-3">
            Called Cards ({calledNumbers.length}/24)
          </h3>
          <div className="flex flex-wrap gap-2 max-h-32 overflow-y-auto">
            {calledNumbers.map((number, index) => (
              <CalledNumber
                key={number}
                number={number}
                isCurrentNumber={index === calledNumbers.length - 1}
                size="sm"
              />
            ))}
          </div>
        </div>
      )}

      {/* Player's Board */}
      {playerBoard && (
        <div>
          <h2 className="text-xl font-semibold text-[var(--app-foreground)] mb-4">Your Board</h2>
          <BingoBoard 
            board={playerBoard} 
            isCurrentPlayer={true}
            showValues={true}
          />
        </div>
      )}

      {/* Other Players' Boards */}
      {gameState.boards.length > 1 && (
        <div>
          <h2 className="text-xl font-semibold text-[var(--app-foreground)] mb-4">
            Other Players ({gameState.boards.length - (playerBoard ? 1 : 0)})
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {gameState.boards
              .filter(board => board.playerId !== address)
              .map(board => (
                <BingoBoard
                  key={board.id}
                  board={board}
                  isCurrentPlayer={false}
                  showValues={false} // Hide other players' numbers for fairness
                />
              ))
            }
          </div>
        </div>
      )}

      {/* Winners Display */}
      {winners.length > 0 && (
        <div className="bg-green-500/10 border border-green-500/20 rounded-xl p-4">
          <div className="flex items-center justify-between mb-2">
            <h3 className="text-lg font-medium text-green-400">Winners! 🎉</h3>
            {isDistributingPrizes && (
              <div className="text-sm text-green-300 animate-pulse">
                Distributing prizes...
              </div>
            )}
          </div>
          <div className="space-y-2">
            {winners.map((winner, index) => {
              const position = index + 1;
              const isTopWinner = position <= Math.ceil(winners.length * 0.3); // Top 30%
              const prizePercentage = isTopWinner 
                ? (80 / Math.ceil(winners.length * 0.3)) 
                : (20 / Math.floor(winners.length * 0.7));
              
              return (
                <div key={winner} className={`p-2 rounded-lg ${isTopWinner ? 'bg-yellow-500/10 border border-yellow-500/20' : 'bg-green-600/10'}`}>
                  <div className="flex items-center justify-between">
                    <div className="text-green-300">
                      <span className={isTopWinner ? 'text-yellow-300 font-bold' : ''}>
                        #{position}: Player {winner.slice(-6)}
                      </span>
                      {winner === address && <span className="ml-2 font-bold text-blue-300">(You!)</span>}
                    </div>
                    <div className={`text-sm ${isTopWinner ? 'text-yellow-400 font-bold' : 'text-green-400'}`}>
                      {prizePercentage.toFixed(1)}% of pool
                      {isTopWinner && <span className="ml-1">🏆</span>}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
          
          {winners.length > 0 && (
            <div className="mt-3 pt-3 border-t border-green-500/20">
              <div className="text-xs text-green-300">
                💡 Top 30% of winners get 80% of prize pool (Pareto distribution)
              </div>
            </div>
          )}
        </div>
      )}

      {/* Game Events Log (for debugging) */}
      {process.env.NODE_ENV === 'development' && gameEvents.length > 0 && (
        <div className="bg-[var(--app-card-bg)] rounded-xl p-4 border border-[var(--app-card-border)]">
          <h3 className="text-sm font-medium text-[var(--app-foreground)] mb-2">Game Events</h3>
          <div className="text-xs text-[var(--app-foreground-muted)] space-y-1 max-h-32 overflow-y-auto">
            {gameEvents.slice(-10).map((event, index) => (
              <div key={index}>
                {new Date(event.timestamp).toLocaleTimeString()}: {event.type}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}