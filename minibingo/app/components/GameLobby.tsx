"use client";

import { useState, useEffect, useCallback } from 'react';
import { useAccount } from 'wagmi';
import { Address, formatEther } from 'viem';
import { useBingoContract, GameSession } from '../hooks/useBingoContract';
import { useBingoEvents } from '../hooks/useBingoEvents';
import { Button, Icon } from './DemoComponents';
import { BingoDebug } from './BingoDebug';
import { SmartContractTester } from './SmartContractTester';

// Known token addresses on Monad Testnet
const KNOWN_TOKENS = {
  MON: '0x0000000000000000000000000000000000000000', // Native MON
  USDC: '0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913', // Mock USDC address for demo
};

interface GameLobbyProps {
  onGameStart: (sessionId: number) => void;
}

export function GameLobby({ onGameStart }: GameLobbyProps) {
  const { address } = useAccount();
  const { 
    sessionCount, 
    getSessionInfo,
    getSessionPlayers,
    getSessionSponsors,
    createGame, 
    joinGameNative, 
    joinGameToken,
    depositPrizeNative,
    isLoading 
  } = useBingoContract();
  
  const { events, getSessionEvents } = useBingoEvents();
  
  const [activeTab, setActiveTab] = useState<'active' | 'my-games' | 'history'>('active');
  const [activeSessions, setActiveSessions] = useState<GameSession[]>([]);
  const [mySessions, setMySessions] = useState<GameSession[]>([]);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [selectedGame, setSelectedGame] = useState<GameSession | null>(null);
  const [showDepositModal, setShowDepositModal] = useState(false);

  // Form states
  const [newGameTitle, setNewGameTitle] = useState('');
  const [newGameEntryFee, setNewGameEntryFee] = useState('0');
  const [newGameTokenType, setNewGameTokenType] = useState<'MON' | 'USDC' | 'OTHER'>('MON');
  const [newGameCustomToken, setNewGameCustomToken] = useState('');
  const [allowFreeEntry, setAllowFreeEntry] = useState(true);
  const [initialPrizePool, setInitialPrizePool] = useState('0');
  const [depositAmount, setDepositAmount] = useState('1');

  // Load all sessions
  const loadSessions = useCallback(async () => {
    if (!sessionCount) return;
    
    const sessions: GameSession[] = [];
    const myGames: GameSession[] = [];
    
    for (let i = 1; i <= sessionCount; i++) {
      const session = await getSessionInfo(i);
      if (session) {
        sessions.push(session);
        
        if (address && session.creator.toLowerCase() === address.toLowerCase()) {
          myGames.push(session);
        }
      }
    }
    
    // Filter active sessions
    setActiveSessions(sessions.filter(s => s.isActive && !s.isFinished));
    setMySessions(myGames);
  }, [sessionCount, getSessionInfo, address]);

  useEffect(() => {
    if (sessionCount > 0) {
      loadSessions();
    }
  }, [sessionCount, loadSessions]);

  // Refresh sessions when blockchain events occur
  useEffect(() => {
    const hasNewEvents = events.sessionCreated.length > 0 || 
                        events.playersJoined.length > 0 || 
                        events.prizesDeposited.length > 0;
    
    if (hasNewEvents) {
      console.log('🔄 Blockchain events detected, refreshing sessions...');
      setTimeout(() => loadSessions(), 1000); // Small delay to ensure data is available
    }
  }, [events.sessionCreated.length, events.playersJoined.length, events.prizesDeposited.length, loadSessions]);

  // Create new game
  const handleCreateGame = async () => {
    if (!newGameTitle.trim()) return;
    
    try {
      // Determine token address
      let tokenAddress = KNOWN_TOKENS.MON;
      if (newGameTokenType === 'USDC') {
        tokenAddress = KNOWN_TOKENS.USDC;
      } else if (newGameTokenType === 'OTHER' && newGameCustomToken.trim()) {
        tokenAddress = newGameCustomToken.trim();
      }
      
      // Use entry fee or 0 if free entry is allowed
      const entryFee = allowFreeEntry && newGameEntryFee === '0' ? '0' : newGameEntryFee;
      
      await createGame(newGameTitle, entryFee, tokenAddress);
      
      // If initial prize pool is specified, deposit it
      if (parseFloat(initialPrizePool) > 0) {
        console.log(`💰 Depositing initial prize pool: ${initialPrizePool} tokens`);
        
        // Use a timeout to allow the create transaction to be processed first
        setTimeout(async () => {
          try {
            // For demo purposes, assume the new session ID is sessionCount + 1
            const newSessionId = sessionCount + 1;
            await depositPrizeNative(newSessionId, initialPrizePool);
            console.log('✅ Initial prize pool deposited successfully');
          } catch (error) {
            console.error('⚠️ Failed to deposit initial prize pool:', error);
          }
        }, 3000); // Wait 3 seconds for create transaction to process
      }
      
      // Reset form and close modal
      setShowCreateModal(false);
      resetCreateForm();
      
      // Refresh sessions after creation
      setTimeout(loadSessions, 2000);
    } catch (error) {
      console.error('Failed to create game:', error);
    }
  };

  // Reset create form
  const resetCreateForm = () => {
    setNewGameTitle('');
    setNewGameEntryFee('0');
    setNewGameTokenType('MON');
    setNewGameCustomToken('');
    setAllowFreeEntry(true);
    setInitialPrizePool('0');
  };

  // Join a game on blockchain
  const handleJoinGame = async (session: GameSession) => {
    if (!address) {
      alert('Please connect your wallet first');
      return;
    }

    try {
      console.log(`🎯 Attempting to join session ${session.id}`);
      
      if (session.tokenAddress === '0x0000000000000000000000000000000000000000') {
        // Join with native MON
        const entryFeeEther = formatEther(session.entryFee);
        console.log(`💰 Joining with ${entryFeeEther} MON entry fee`);
        await joinGameNative(session.id, entryFeeEther);
      } else {
        // Handle ERC20 token joining  
        console.log('🪙 Joining with ERC20 token');
        await joinGameToken(session.id);
      }
      
      console.log(`✅ Successfully joined session ${session.id}, starting game interface`);
      
      // Start the game interface
      onGameStart(session.id);
    } catch (error) {
      console.error('❌ Failed to join game:', error);
      alert(`Failed to join game: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  };

  // Deposit prize to a game
  const handleDepositPrize = async () => {
    if (!selectedGame || !depositAmount) return;
    
    try {
      await depositPrizeNative(selectedGame.id, depositAmount);
      setShowDepositModal(false);
      setDepositAmount('1');
      setSelectedGame(null);
      // Refresh sessions after deposit
      setTimeout(loadSessions, 2000);
    } catch (error) {
      console.error('Failed to deposit prize:', error);
    }
  };

  const formatTokenAmount = (amount: bigint, tokenAddress: Address) => {
    if (tokenAddress === KNOWN_TOKENS.USDC) {
      // USDC has 6 decimals
      return (Number(amount) / 1e6).toFixed(2);
    } else {
      // MON and most tokens have 18 decimals
      return (Number(amount) / 1e18).toFixed(3);
    }
  };

  const getTokenSymbol = (tokenAddress: Address) => {
    if (tokenAddress === KNOWN_TOKENS.MON) return 'MON';
    if (tokenAddress === KNOWN_TOKENS.USDC) return 'USDC';
    return 'TOKEN';
  };

  const formatAddress = (addr: Address) => {
    return `${addr.slice(0, 6)}...${addr.slice(-4)}`;
  };

  return (
    <div className="space-y-6">
      {/* Debug Panel - only show in development or when needed */}
      {process.env.NODE_ENV === 'development' && <BingoDebug />}
      
      {/* Smart Contract Tester - only show in development */}
      {process.env.NODE_ENV === 'development' && <SmartContractTester />}
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-[var(--app-foreground)] flex items-center gap-2">
            🎲 MONAD BINGO
          </h1>
          <p className="text-[var(--app-foreground-muted)] mt-1">
            Sistema democrático - Juegos Activos
          </p>
        </div>
        
        <Button
          onClick={() => setShowCreateModal(true)}
          variant="primary"
          size="lg"
          icon={<Icon name="plus" size="sm" />}
          disabled={Boolean(!address)}
        >
          Crear Nueva Partida
        </Button>
      </div>

      {/* Navigation Tabs */}
      <div className="flex space-x-1 bg-[var(--app-card-bg)] rounded-lg p-1 border border-[var(--app-card-border)]">
        <button
          onClick={() => setActiveTab('active')}
          className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
            activeTab === 'active'
              ? 'bg-[var(--app-accent)] text-white'
              : 'text-[var(--app-foreground-muted)] hover:text-[var(--app-foreground)]'
          }`}
        >
          Juegos Activos
        </button>
        <button
          onClick={() => setActiveTab('my-games')}
          className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
            activeTab === 'my-games'
              ? 'bg-[var(--app-accent)] text-white'
              : 'text-[var(--app-foreground-muted)] hover:text-[var(--app-foreground)]'
          }`}
        >
          Mis Partidas
        </button>
        <button
          onClick={() => setActiveTab('history')}
          className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
            activeTab === 'history'
              ? 'bg-[var(--app-accent)] text-white'
              : 'text-[var(--app-foreground-muted)] hover:text-[var(--app-foreground)]'
          }`}
        >
          Historial
        </button>
      </div>

      {/* Games List */}
      <div className="space-y-4">
        {activeTab === 'active' && (
          <>
            {activeSessions.length === 0 ? (
              <div className="bg-[var(--app-card-bg)] rounded-xl p-8 border border-[var(--app-card-border)] text-center">
                <Icon name="star" size="lg" className="text-[var(--app-foreground-muted)] mx-auto mb-4" />
                <h3 className="text-lg font-medium text-[var(--app-foreground)] mb-2">
                  No hay juegos activos
                </h3>
                <p className="text-[var(--app-foreground-muted)] mb-4">
                  ¡Sé el primero en crear una partida democrática!
                </p>
                <Button
                  onClick={() => setShowCreateModal(true)}
                  variant="primary"
                  disabled={Boolean(!address)}
                >
                  Crear Primera Partida
                </Button>
              </div>
            ) : (
              activeSessions.map((session) => (
                <div
                  key={session.id}
                  className="bg-[var(--app-card-bg)] rounded-xl p-6 border border-[var(--app-card-border)] hover:border-[var(--app-accent)] transition-colors"
                >
                  <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-2">
                        <h3 className="text-xl font-semibold text-[var(--app-foreground)]">
                          {session.entryFee > 0 ? '💎' : '🏆'} "{session.gameTitle}"
                        </h3>
                        <span className="text-sm text-[var(--app-foreground-muted)]">
                          - ID #{session.id}
                        </span>
                      </div>
                      
                      <div className="grid grid-cols-2 gap-4 text-sm">
                        <div>
                          <span className="text-[var(--app-foreground-muted)]">Creador:</span>
                          <div className="font-mono">{formatAddress(session.creator)}</div>
                        </div>
                        <div>
                          <span className="text-[var(--app-foreground-muted)]">Prize Pool:</span>
                          <div className="font-semibold text-[var(--app-accent)]">
                            {formatTokenAmount(session.totalPrizePool, session.tokenAddress)} {getTokenSymbol(session.tokenAddress)} 💰
                          </div>
                        </div>
                        <div>
                          <span className="text-[var(--app-foreground-muted)]">Jugadores:</span>
                          <div className="font-semibold">
                            {session.currentPlayers}/{session.maxPlayers} 👥
                          </div>
                        </div>
                        <div>
                          <span className="text-[var(--app-foreground-muted)]">Entry Fee:</span>
                          <div className="font-semibold">
                            {session.entryFee > 0 
                              ? `${formatTokenAmount(session.entryFee, session.tokenAddress)} ${getTokenSymbol(session.tokenAddress)} 💳`
                              : 'GRATIS ✨'
                            }
                          </div>
                        </div>
                      </div>
                    </div>
                    
                    <div className="flex flex-wrap gap-2">
                      <Button
                        onClick={() => handleJoinGame(session)}
                        variant="primary"
                        disabled={Boolean(!address || isLoading)}
                        size="sm"
                      >
                        Unirse
                      </Button>
                      <Button
                        onClick={() => {
                          setSelectedGame(session);
                          setShowDepositModal(true);
                        }}
                        variant="secondary"
                        disabled={Boolean(!address || isLoading)}
                        size="sm"
                      >
                        Depositar Premio
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={async () => {
                          // Show detailed session info from blockchain
                          const players = await getSessionPlayers(session.id);
                          const sponsors = await getSessionSponsors(session.id);
                          const events = getSessionEvents(session.id);
                          
                          console.log(`ℹ️ Detailed info for session ${session.id}:`);
                          console.log('👥 Players:', players);
                          console.log('💰 Sponsors:', sponsors);
                          console.log('📊 Events:', events);
                          
                          alert(`Session ${session.id} Info:\n\nPlayers: ${players.length}\nSponsors: ${sponsors.sponsors.length}\nCheck console for details`);
                        }}
                      >
                        Ver Info
                      </Button>
                    </div>
                  </div>
                </div>
              ))
            )}
          </>
        )}

        {activeTab === 'my-games' && (
          <>
            {mySessions.length === 0 ? (
              <div className="bg-[var(--app-card-bg)] rounded-xl p-8 border border-[var(--app-card-border)] text-center">
                <h3 className="text-lg font-medium text-[var(--app-foreground)] mb-2">
                  No has creado ninguna partida
                </h3>
                <p className="text-[var(--app-foreground-muted)] mb-4">
                  Crea tu primera partida democrática y contrólala completamente
                </p>
                <Button
                  onClick={() => setShowCreateModal(true)}
                  variant="primary"
                  disabled={Boolean(!address)}
                >
                  Crear Mi Primera Partida
                </Button>
              </div>
            ) : (
              mySessions.map((session) => (
                <div
                  key={session.id}
                  className="bg-[var(--app-card-bg)] rounded-xl p-6 border-2 border-[var(--app-accent)] border-opacity-50"
                >
                  <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center gap-2">
                      <Icon name="star" className="text-[var(--app-accent)]" />
                      <span className="text-sm font-medium text-[var(--app-accent)]">TU PARTIDA</span>
                    </div>
                    <span className="text-sm text-[var(--app-foreground-muted)]">ID #{session.id}</span>
                  </div>
                  
                  <h3 className="text-xl font-semibold text-[var(--app-foreground)] mb-4">
                    "{session.gameTitle}"
                  </h3>
                  
                  <div className="grid grid-cols-2 gap-4 text-sm mb-4">
                    <div>
                      <span className="text-[var(--app-foreground-muted)]">Prize Pool:</span>
                      <div className="font-semibold text-[var(--app-accent)]">
                        {formatTokenAmount(session.totalPrizePool, session.tokenAddress)} {getTokenSymbol(session.tokenAddress)}
                      </div>
                    </div>
                    <div>
                      <span className="text-[var(--app-foreground-muted)]">Jugadores:</span>
                      <div className="font-semibold">
                        {session.currentPlayers}/{session.maxPlayers}
                      </div>
                    </div>
                  </div>
                  
                  <div className="flex gap-2">
                    {session.isActive && !session.isFinished && (
                      <Button variant="primary" size="sm">
                        Iniciar Juego
                      </Button>
                    )}
                    <Button variant="secondary" size="sm">
                      Administrar
                    </Button>
                  </div>
                </div>
              ))
            )}
          </>
        )}

        {activeTab === 'history' && (
          <div className="bg-[var(--app-card-bg)] rounded-xl p-8 border border-[var(--app-card-border)] text-center">
            <h3 className="text-lg font-medium text-[var(--app-foreground)] mb-2">
              Historial de Juegos
            </h3>
            <p className="text-[var(--app-foreground-muted)]">
              Próximamente: Historial de juegos completados
            </p>
          </div>
        )}
      </div>

      {/* Create Game Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-[var(--app-card-bg)] rounded-xl p-6 w-full max-w-lg border border-[var(--app-card-border)] max-h-[90vh] overflow-y-auto">
            <div className="flex items-center gap-2 mb-6">
              <Icon name="plus" className="text-[var(--app-accent)]" />
              <h3 className="text-xl font-semibold text-[var(--app-foreground)]">
                🎮 Crear Nueva Partida de Bingo
              </h3>
            </div>
            
            <div className="space-y-5">
              {/* Game Title */}
              <div>
                <label className="block text-sm font-medium text-[var(--app-foreground)] mb-2">
                  Título del Juego:
                </label>
                <input
                  type="text"
                  value={newGameTitle}
                  onChange={(e) => setNewGameTitle(e.target.value)}
                  placeholder="ej: Bingo de Viernes Nocturno"
                  className="w-full px-4 py-3 bg-[var(--app-background)] border border-[var(--app-card-border)] rounded-lg text-[var(--app-foreground)] focus:border-[var(--app-accent)] focus:ring-2 focus:ring-[var(--app-accent)]/20 outline-none transition-all"
                />
              </div>

              {/* Token Selection */}
              <div>
                <label className="block text-sm font-medium text-[var(--app-foreground)] mb-3">
                  Token para premios:
                </label>
                <div className="space-y-2">
                  <label className="flex items-center space-x-2 cursor-pointer">
                    <input
                      type="radio"
                      name="tokenType"
                      value="MON"
                      checked={newGameTokenType === 'MON'}
                      onChange={(e) => setNewGameTokenType(e.target.value as 'MON')}
                      className="text-[var(--app-accent)] focus:ring-[var(--app-accent)]"
                    />
                    <span className="text-[var(--app-foreground)]">MON (Nativo)</span>
                  </label>
                  <label className="flex items-center space-x-2 cursor-pointer">
                    <input
                      type="radio"
                      name="tokenType"
                      value="USDC"
                      checked={newGameTokenType === 'USDC'}
                      onChange={(e) => setNewGameTokenType(e.target.value as 'USDC')}
                      className="text-[var(--app-accent)] focus:ring-[var(--app-accent)]"
                    />
                    <span className="text-[var(--app-foreground)]">USDC</span>
                  </label>
                  <label className="flex items-center space-x-2 cursor-pointer">
                    <input
                      type="radio"
                      name="tokenType"
                      value="OTHER"
                      checked={newGameTokenType === 'OTHER'}
                      onChange={(e) => setNewGameTokenType(e.target.value as 'OTHER')}
                      className="text-[var(--app-accent)] focus:ring-[var(--app-accent)]"
                    />
                    <span className="text-[var(--app-foreground)]">Otro:</span>
                    {newGameTokenType === 'OTHER' && (
                      <input
                        type="text"
                        value={newGameCustomToken}
                        onChange={(e) => setNewGameCustomToken(e.target.value)}
                        placeholder="0x..."
                        className="flex-1 px-3 py-1 text-sm bg-[var(--app-background)] border border-[var(--app-card-border)] rounded text-[var(--app-foreground)] focus:border-[var(--app-accent)] outline-none"
                      />
                    )}
                  </label>
                </div>
              </div>

              {/* Entry Fee */}
              <div>
                <label className="block text-sm font-medium text-[var(--app-foreground)] mb-2">
                  Entry Fee:
                </label>
                <div className="flex items-center gap-3">
                  <div className="flex-1">
                    <div className="flex">
                      <input
                        type="number"
                        value={newGameEntryFee}
                        onChange={(e) => setNewGameEntryFee(e.target.value)}
                        placeholder="0"
                        min="0"
                        step="0.1"
                        disabled={allowFreeEntry && newGameEntryFee === '0'}
                        className="flex-1 px-4 py-3 bg-[var(--app-background)] border border-[var(--app-card-border)] rounded-l-lg text-[var(--app-foreground)] focus:border-[var(--app-accent)] outline-none disabled:opacity-50"
                      />
                      <div className="px-3 py-3 bg-[var(--app-card-bg)] border border-l-0 border-[var(--app-card-border)] rounded-r-lg text-[var(--app-foreground-muted)] text-sm flex items-center">
                        {newGameTokenType}
                      </div>
                    </div>
                  </div>
                </div>
                <label className="flex items-center space-x-2 mt-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={allowFreeEntry}
                    onChange={(e) => {
                      setAllowFreeEntry(e.target.checked);
                      if (e.target.checked) {
                        setNewGameEntryFee('0');
                      }
                    }}
                    className="rounded text-[var(--app-accent)] focus:ring-[var(--app-accent)]"
                  />
                  <span className="text-sm text-[var(--app-foreground)]">☑️ Permitir entrada gratis</span>
                </label>
              </div>

              {/* Initial Prize Pool */}
              <div>
                <label className="block text-sm font-medium text-[var(--app-foreground)] mb-2">
                  Prize Pool inicial (opcional):
                </label>
                <div className="flex">
                  <input
                    type="number"
                    value={initialPrizePool}
                    onChange={(e) => setInitialPrizePool(e.target.value)}
                    placeholder="0"
                    min="0"
                    step="0.1"
                    className="flex-1 px-4 py-3 bg-[var(--app-background)] border border-[var(--app-card-border)] rounded-l-lg text-[var(--app-foreground)] focus:border-[var(--app-accent)] outline-none"
                  />
                  <div className="px-3 py-3 bg-[var(--app-card-bg)] border border-l-0 border-[var(--app-card-border)] rounded-r-lg text-[var(--app-foreground-muted)] text-sm flex items-center">
                    {newGameTokenType}
                  </div>
                </div>
                <p className="text-xs text-[var(--app-foreground-muted)] mt-1">
                  Tu propia contribución inicial al premio
                </p>
              </div>
            </div>
            
            {/* Action Buttons */}
            <div className="flex gap-3 mt-8 pt-4 border-t border-[var(--app-card-border)]">
              <Button
                onClick={() => {
                  setShowCreateModal(false);
                  resetCreateForm();
                }}
                variant="ghost"
                className="flex-1"
              >
                Cancelar
              </Button>
              <Button
                onClick={handleCreateGame}
                variant="primary"
                className="flex-1"
                disabled={!newGameTitle.trim() || isLoading || (newGameTokenType === 'OTHER' && !newGameCustomToken.trim())}
              >
                {isLoading ? 'Creando...' : 'Crear Partida'}
              </Button>
            </div>

            {/* Preview */}
            {newGameTitle.trim() && (
              <div className="mt-4 p-4 bg-[var(--app-background)] rounded-lg border border-[var(--app-card-border)]">
                <p className="text-xs text-[var(--app-foreground-muted)] mb-2">Vista previa:</p>
                <div className="text-sm">
                  <div className="font-semibold text-[var(--app-foreground)]">🎮 "{newGameTitle}"</div>
                  <div className="text-[var(--app-foreground-muted)]">
                    Token: {newGameTokenType === 'OTHER' ? newGameCustomToken.slice(0, 8) + '...' : newGameTokenType} • 
                    Entry: {allowFreeEntry && newGameEntryFee === '0' ? 'GRATIS ✨' : `${newGameEntryFee} ${newGameTokenType} 💳`} • 
                    Prize inicial: {initialPrizePool || '0'} {newGameTokenType}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Deposit Prize Modal */}
      {showDepositModal && selectedGame && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-[var(--app-card-bg)] rounded-xl p-6 w-full max-w-md border border-[var(--app-card-border)]">
            <h3 className="text-xl font-semibold text-[var(--app-foreground)] mb-4">
              Depositar Premio
            </h3>
            
            <div className="mb-4 p-4 bg-[var(--app-background)] rounded-lg">
              <h4 className="font-medium text-[var(--app-foreground)] mb-2">
                "{selectedGame.gameTitle}"
              </h4>
              <p className="text-sm text-[var(--app-foreground-muted)]">
                Prize Pool actual: {formatTokenAmount(selectedGame.totalPrizePool, selectedGame.tokenAddress)} {getTokenSymbol(selectedGame.tokenAddress)}
              </p>
            </div>
            
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-[var(--app-foreground-muted)] mb-2">
                  Cantidad a Depositar (MON)
                </label>
                <input
                  type="number"
                  value={depositAmount}
                  onChange={(e) => setDepositAmount(e.target.value)}
                  placeholder="1.0"
                  min="0.01"
                  step="0.1"
                  className="w-full px-3 py-2 bg-[var(--app-background)] border border-[var(--app-card-border)] rounded-lg text-[var(--app-foreground)] focus:border-[var(--app-accent)] outline-none"
                />
              </div>
            </div>
            
            <div className="flex gap-3 mt-6">
              <Button
                onClick={() => {
                  setShowDepositModal(false);
                  setSelectedGame(null);
                }}
                variant="ghost"
                className="flex-1"
              >
                Cancelar
              </Button>
              <Button
                onClick={handleDepositPrize}
                variant="primary"
                className="flex-1"
                disabled={!depositAmount || parseFloat(depositAmount) <= 0 || isLoading}
              >
                {isLoading ? 'Depositando...' : 'Depositar'}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}