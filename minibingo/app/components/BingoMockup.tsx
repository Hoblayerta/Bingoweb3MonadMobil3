"use client";

import { useState, useEffect, useCallback } from 'react';
import { useAccount } from 'wagmi';
import { CardDisplay } from './CardDisplay';
import { Button } from './DemoComponents';
import { useBingoContract } from '../hooks/useBingoContract';
import { useBingoEvents } from '../hooks/useBingoEvents';

interface BingoMockupProps {
  onGameStart?: () => void;
  onGameEnd?: (winners: string[]) => void;
}

export function BingoMockup({ onGameStart, onGameEnd }: BingoMockupProps) {
  const { address } = useAccount();
  const {
    createGame,
    joinGameNative,
    startGame: startGameOnChain,
    finishGame,
    isLoading
  } = useBingoContract();
  
  const { events, getSessionEvents } = useBingoEvents();

  const [gameStatus, setGameStatus] = useState<'waiting' | 'active' | 'completed'>('waiting');
  const [currentCard, setCurrentCard] = useState<number | null>(null);
  const [calledCards, setCalledCards] = useState<number[]>([]);
  const [timeRemaining, setTimeRemaining] = useState(60);
  const [winners, setWinners] = useState<string[]>([]);
  const [cardIndex, setCardIndex] = useState(0);
  const [sessionId, setSessionId] = useState<number | null>(null);
  const [gameTitle, setGameTitle] = useState('Bingo Mockup');
  const [entryFee, setEntryFee] = useState('0');

  // Secuencia de cartas barajeadas (1-24)
  const [shuffledSequence] = useState(() => {
    const cards = Array.from({ length: 24 }, (_, i) => i + 1);
    // Fisher-Yates shuffle
    for (let i = cards.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [cards[i], cards[j]] = [cards[j], cards[i]];
    }
    return cards;
  });

  const createSession = useCallback(async () => {
    if (!address) {
      console.error('❌ No wallet connected');
      return;
    }

    try {
      console.log('🚀 Creating session on blockchain...');
      const tx = await createGame(gameTitle, entryFee);
      console.log('✅ Session creation transaction:', tx);
      
      // Esperar el evento SessionCreated del blockchain
      console.log('⏳ Esperando evento SessionCreated...');
      // El hook useBingoEvents ya está escuchando eventos, se actualizará automáticamente
    } catch (error) {
      console.error('❌ Error creating session:', error);
    }
  }, [address, createGame, gameTitle, entryFee]);

  const joinSession = useCallback(async () => {
    if (!address || !sessionId) {
      console.error('❌ No wallet connected or session ID');
      return;
    }

    try {
      console.log(`🎯 Joining session ${sessionId}...`);
      const tx = await joinGameNative(sessionId, entryFee);
      console.log('✅ Join session transaction:', tx);
      console.log(`👤 Player ${address} joined session ${sessionId}`);
    } catch (error) {
      console.error('❌ Error joining session:', error);
    }
  }, [address, sessionId, entryFee, joinGameNative]);

  const startGame = useCallback(async () => {
    if (!sessionId) {
      console.error('❌ No session ID');
      return;
    }

    try {
      console.log(`🚀 Starting game session ${sessionId} on blockchain...`);
      const tx = await startGameOnChain(sessionId);
      console.log('✅ Game start transaction:', tx);

      setGameStatus('active');
      setCurrentCard(null);
      setCalledCards([]);
      setWinners([]);
      setCardIndex(0);
      setTimeRemaining(60);
      
      onGameStart?.();
      
      console.log('🎮 Game started with 2.3s card interval');
    } catch (error) {
      console.error('❌ Error starting game:', error);
    }
  }, [sessionId, startGameOnChain, onGameStart]);

  const endGame = useCallback(async () => {
    setGameStatus('completed');
    
    // Obtener ganadores reales del blockchain
    if (sessionId) {
      const sessionEvents = getSessionEvents(sessionId);
      const finalWinners = sessionEvents.winners.map(w => w.winner);
      
      setWinners(finalWinners);
      console.log('🏁 Game completed with winners from blockchain:', finalWinners);

      try {
        // Solo finalizar sesión si hay ganadores
        if (finalWinners.length > 0) {
          console.log(`🎯 Finishing session ${sessionId} and distributing prizes...`);
          const finishTx = await finishGame(sessionId);
          console.log('✅ Game finish transaction:', finishTx);
        } else {
          console.log('ℹ️ No winners to register, finishing game without distribution');
        }
      } catch (error) {
        console.error('❌ Error finishing game:', error);
      }
    } else {
      // Fallback si no hay sessionId (solo para desarrollo)
      const fallbackWinners = [address || '0x1234567890123456789012345678901234567890'];
      setWinners(fallbackWinners);
      console.log('🏁 Game completed with fallback winners:', fallbackWinners);
    }
    
    onGameEnd?.(winners);
  }, [onGameEnd, sessionId, finishGame, address, getSessionEvents, winners]);

  useEffect(() => {
    if (gameStatus !== 'active') return;

    // Timer para la duración del juego (60 segundos)
    const gameTimer = setInterval(() => {
      setTimeRemaining(prev => {
        if (prev <= 1) {
          clearInterval(gameTimer);
          endGame();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    // Timer para revelar cartas cada 2.3 segundos
    const cardTimer = setInterval(() => {
      if (cardIndex < shuffledSequence.length) {
        const nextCard = shuffledSequence[cardIndex];
        setCurrentCard(nextCard);
        setCalledCards(prev => [...prev, nextCard]);
        setCardIndex(prev => prev + 1);
        
        console.log(`🎴 Card revealed: #${nextCard} (${cardIndex + 1}/24)`);
        
        // Verificar si hay ganadores registrados en el blockchain para esta sesión
        if (sessionId) {
          const sessionEvents = getSessionEvents(sessionId);
          const currentWinners = sessionEvents.winners.map(w => w.winner);
          
          // Actualizar ganadores desde eventos reales del blockchain
          if (currentWinners.length > winners.length) {
            setWinners(currentWinners);
            console.log('🏆 Ganadores actualizados desde blockchain:', currentWinners);
          }
        }
      }
    }, 2300); // 2.3 segundos

    return () => {
      clearInterval(gameTimer);
      clearInterval(cardTimer);
    };
  }, [gameStatus, cardIndex, shuffledSequence, sessionId, getSessionEvents, winners.length, endGame]);

  const resetGame = () => {
    setGameStatus('waiting');
    setCurrentCard(null);
    setCalledCards([]);
    setWinners([]);
    setCardIndex(0);
    setTimeRemaining(60);
    setSessionId(null);
  };

  // Efecto para detectar cuando se crea una sesión desde eventos del blockchain
  useEffect(() => {
    if (!sessionId && events.sessionCreated.length > 0) {
      const latestSession = events.sessionCreated[events.sessionCreated.length - 1];
      if (latestSession.creator === address) {
        setSessionId(latestSession.sessionId);
        console.log('🎮 Session ID actualizado desde blockchain:', latestSession.sessionId);
      }
    }
  }, [events.sessionCreated, sessionId, address]);

  // Efecto para detectar cuando el juego inicia desde eventos del blockchain
  useEffect(() => {
    if (sessionId && gameStatus === 'waiting') {
      const sessionEvents = getSessionEvents(sessionId);
      // Si hay jugadores unidos y la sesión está activa en el blockchain
      if (sessionEvents.players.length > 0) {
        console.log('👥 Jugadores detectados en blockchain:', sessionEvents.players.length);
        // Aquí podríamos iniciar el juego automáticamente si se detecta que empezó en el blockchain
      }
    }
  }, [sessionId, gameStatus, getSessionEvents, events.playersJoined]);

  return (
    <div className="max-w-4xl mx-auto p-6 space-y-6">
      {/* Header */}
      <div className="text-center">
        <h1 className="text-3xl font-bold text-[var(--app-foreground)] mb-2">
          🎯 Mockup de Partida de Bingo
        </h1>
        <p className="text-[var(--app-foreground-muted)]">
          Cartas cambian cada 2.3 segundos - Duración: 60 segundos
        </p>
      </div>

      {/* Session Creation */}
      {!sessionId && (
        <div className="bg-[var(--app-card-bg)] rounded-xl p-6 border border-[var(--app-card-border)]">
          <h3 className="text-lg font-semibold text-[var(--app-foreground)] mb-4">
            🎮 Crear Sesión en Blockchain
          </h3>
          
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-[var(--app-foreground-muted)] mb-2">
                Título del Juego
              </label>
              <input
                type="text"
                value={gameTitle}
                onChange={(e) => setGameTitle(e.target.value)}
                className="w-full p-3 bg-[var(--app-input-bg)] border border-[var(--app-input-border)] rounded-lg text-[var(--app-foreground)]"
                placeholder="Nombre de la partida"
              />
            </div>
            
            <div>
              <label className="block text-sm font-medium text-[var(--app-foreground-muted)] mb-2">
                Tarifa de Entrada (MON)
              </label>
              <input
                type="number"
                value={entryFee}
                onChange={(e) => setEntryFee(e.target.value)}
                className="w-full p-3 bg-[var(--app-input-bg)] border border-[var(--app-input-border)] rounded-lg text-[var(--app-foreground)]"
                placeholder="0"
                step="0.1"
                min="0"
              />
            </div>
            
            <Button
              onClick={createSession}
              variant="primary"
              disabled={isLoading}
            >
              {isLoading ? '⏳ Creando...' : '📝 Crear Sesión en Blockchain'}
            </Button>
          </div>
        </div>
      )}

      {/* Session Controls */}
      {sessionId && gameStatus === 'waiting' && (
        <div className="bg-[var(--app-card-bg)] rounded-xl p-6 border border-[var(--app-card-border)]">
          <div className="flex justify-between items-center mb-4">
            <div>
              <div className="text-lg font-semibold text-[var(--app-foreground)]">
                Sesión #{sessionId} - {gameTitle}
              </div>
              <div className="text-sm text-[var(--app-foreground-muted)]">
                Tarifa: {entryFee} MON | Estado: Esperando jugadores
                {events.playersJoined.filter(e => e.sessionId === sessionId).length > 0 && (
                  <span className="ml-2 text-green-400">
                    👥 {events.playersJoined.filter(e => e.sessionId === sessionId).length} jugadores
                  </span>
                )}
              </div>
            </div>
            
            <div className="flex items-center space-x-3">
              <Button
                onClick={joinSession}
                variant="secondary"
                disabled={isLoading}
              >
                {isLoading ? '⏳ Uniéndose...' : '👤 Unirse a Sesión'}
              </Button>
              
              <Button
                onClick={startGame}
                variant="primary"
                disabled={isLoading}
              >
                {isLoading ? '⏳ Iniciando...' : '🚀 Iniciar Juego en Blockchain'}
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Game Controls */}
      {sessionId && gameStatus !== 'waiting' && (
        <div className="bg-[var(--app-card-bg)] rounded-xl p-6 border border-[var(--app-card-border)]">
          <div className="flex justify-between items-center mb-4">
            <div className="text-lg font-semibold text-[var(--app-foreground)]">
              Sesión #{sessionId} - Estado: {gameStatus === 'active' ? 'Activo' : 'Completado'}
            </div>
            
            <div className="flex items-center space-x-4">
              {gameStatus === 'completed' && (
                <Button onClick={resetGame} variant="secondary">
                  🔄 Nueva Sesión
                </Button>
              )}
              
              {gameStatus === 'active' && (
                <div className="text-2xl font-bold text-[var(--app-accent)]">
                  ⏱️ {timeRemaining}s
                </div>
              )}
            </div>
          </div>

          <div className="grid grid-cols-3 gap-4 text-sm text-[var(--app-foreground-muted)]">
            <div>Cartas reveladas: {calledCards.length}/24</div>
            <div>Intervalo: 2.3s</div>
            <div>Ganadores: {winners.length}</div>
          </div>
          
          {/* Info de eventos del blockchain */}
          {sessionId && (
            <div className="mt-3 p-2 bg-blue-500/10 rounded-lg text-xs">
              <div className="text-blue-300">
                🔗 Blockchain: {events.playersJoined.filter(e => e.sessionId === sessionId).length} jugadores,
                {' '}{events.winnersRegistered.filter(e => e.sessionId === sessionId).length} ganadores
              </div>
            </div>
          )}
        </div>
      )}

      {/* Current Card Display */}
      {gameStatus === 'active' && currentCard && (
        <div className="bg-[var(--app-card-bg)] rounded-xl p-6 border border-[var(--app-card-border)]">
          <div className="text-center">
            <h2 className="text-xl font-bold text-[var(--app-foreground)] mb-4">
              Carta Actual
            </h2>
            
            <div className="flex justify-center mb-4">
              <CardDisplay 
                cardNumber={currentCard}
                size="xl"
                showNumber={true}
                className="shadow-2xl animate-pulse"
              />
            </div>
            
            <div className="text-2xl font-bold text-[var(--app-accent)]">
              Carta #{currentCard}
            </div>
            <div className="text-sm text-[var(--app-foreground-muted)] mt-2">
              ({cardIndex}/24 cartas reveladas)
            </div>
          </div>
        </div>
      )}

      {/* Called Cards History */}
      {calledCards.length > 0 && (
        <div className="bg-[var(--app-card-bg)] rounded-xl p-4 border border-[var(--app-card-border)]">
          <h3 className="text-lg font-medium text-[var(--app-foreground)] mb-3">
            Cartas Reveladas ({calledCards.length}/24)
          </h3>
          <div className="flex flex-wrap gap-2 max-h-32 overflow-y-auto">
            {calledCards.map((cardNumber, index) => (
              <CardDisplay
                key={cardNumber}
                cardNumber={cardNumber}
                size="sm"
                showNumber={true}
                className={index === calledCards.length - 1 ? 'border-yellow-400 scale-110' : 'border-gray-500'}
              />
            ))}
          </div>
        </div>
      )}

      {/* Winners Display */}
      {winners.length > 0 && (
        <div className="bg-green-500/10 border border-green-500/20 rounded-xl p-6">
          <h3 className="text-xl font-bold text-green-400 mb-4 text-center">
            🏆 Ganadores
          </h3>
          
          <div className="space-y-3">
            {winners.map((winner, index) => {
              const position = index + 1;
              const prizeAmount = Math.floor((1000 / position) * 100) / 100; // Premio decreciente
              
              return (
                <div key={winner} className="p-4 rounded-lg bg-green-600/10 border border-green-500/20">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-3">
                      <div className="w-8 h-8 bg-yellow-400 rounded-full flex items-center justify-center text-black font-bold">
                        {position}
                      </div>
                      <div>
                        <div className="font-semibold text-green-300">
                          {winner}
                        </div>
                        <div className="text-xs text-green-400">
                          Completó en {Math.floor(Math.random() * 40) + 20}s
                        </div>
                      </div>
                    </div>
                    
                    <div className="text-right">
                      <div className="text-yellow-300 font-bold text-lg">
                        {prizeAmount} MON
                      </div>
                      <div className="text-xs text-green-400">
                        Premio
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Prize Distribution Summary */}
          <div className="mt-6 pt-4 border-t border-green-500/20">
            <h4 className="text-lg font-semibold text-green-300 mb-3">
              📊 Distribución de Premios
            </h4>
            
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
              <div className="bg-green-600/20 p-3 rounded-lg">
                <div className="text-green-300 font-bold">Premio Total</div>
                <div className="text-yellow-300 text-xl">1000 MON</div>
              </div>
              
              <div className="bg-blue-600/20 p-3 rounded-lg">
                <div className="text-blue-300 font-bold">Jugadores</div>
                <div className="text-white text-xl">25</div>
              </div>
              
              <div className="bg-purple-600/20 p-3 rounded-lg">
                <div className="text-purple-300 font-bold">Ganadores</div>
                <div className="text-white text-xl">{winners.length}</div>
              </div>
            </div>

            <div className="mt-4 p-3 bg-black/20 rounded-lg">
              <div className="text-xs text-green-300">
                💡 Los premios se distribuyen automáticamente a través del smart contract
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Game Instructions */}
      <div className="bg-[var(--app-card-bg)] rounded-xl p-4 border border-[var(--app-card-border)]">
        <h3 className="text-lg font-medium text-[var(--app-foreground)] mb-3">
          Instrucciones del Juego Real
        </h3>
        <div className="text-sm text-[var(--app-foreground-muted)] space-y-2">
          <div>• <strong>1. Crear Sesión</strong>: Define título y tarifa de entrada</div>
          <div>• <strong>2. Unirse</strong>: Conecta tu wallet y únete a la sesión</div>
          <div>• <strong>3. Iniciar</strong>: Comienza el juego de 60 segundos</div>
          <div>• Cartas se revelan automáticamente cada <strong>2.3 segundos</strong></div>
          <div>• 24 cartas en total (números 1-24)</div>
          <div>• Ganadores se registran en el blockchain automáticamente</div>
          <div>• Premios se distribuyen via smart contract al finalizar</div>
          <div>• <strong>Conectado al Smart Contract Real</strong> - Eventos en tiempo real desde blockchain</div>
          <div>• <strong>Ganadores detectados automáticamente</strong> desde eventos del contrato</div>
        </div>
      </div>

      {/* Debug Info */}
      {process.env.NODE_ENV === 'development' && (
        <div className="bg-[var(--app-card-bg)] rounded-xl p-4 border border-[var(--app-card-border)]">
          <h3 className="text-sm font-medium text-[var(--app-foreground)] mb-2">
            Debug Info - Blockchain Connected
          </h3>
          <div className="text-xs text-[var(--app-foreground-muted)] space-y-1">
            <div>Wallet: {address ? `${address.slice(0, 8)}...${address.slice(-6)}` : 'No conectada'}</div>
            <div>Sesión ID: {sessionId || 'No creada'}</div>
            <div>Eventos: {events.sessionCreated.length} sesiones, {events.playersJoined.length} joins</div>
            <div>Ganadores BC: {events.winnersRegistered.filter(e => e.sessionId === sessionId).length}</div>
            <div>Secuencia: [{shuffledSequence.join(', ')}]</div>
            <div>Estado: {gameStatus}</div>
            <div>Índice actual: {cardIndex}</div>
            <div>Tiempo restante: {timeRemaining}s</div>
            <div>Loading: {isLoading ? 'Sí' : 'No'}</div>
          </div>
        </div>
      )}
    </div>
  );
}