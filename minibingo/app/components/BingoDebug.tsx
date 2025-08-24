"use client";

import { useState, useEffect, useCallback } from 'react';
import { useAccount, useChainId, useBlockNumber } from 'wagmi';
import { useBingoContract } from '../hooks/useBingoContract';
import { useBingoEvents } from '../hooks/useBingoEvents';
import { Button } from './DemoComponents';
import { formatEther } from 'viem';

interface NetworkInfo {
  chainId: number;
  blockNumber?: string;
  isConnected: boolean;
  address?: string;
}

interface ContractInfo {
  sessionCount: number;
  contractAddress: string;
}

interface EventsInfo {
  sessionCreated: number;
  playersJoined: number;
  prizesDeposited: number;
  // recent field removed as it's not used in the UI
}

interface SessionInfo {
  id: number;
  gameTitle: string;
  creator: string;
  currentPlayers: number;
  maxPlayers: number;
  entryFee: string;
  totalPrizePool: string;
  isActive: boolean;
}

interface DebugInfo {
  network: NetworkInfo;
  contract: ContractInfo;
  events: EventsInfo;
  sessions: SessionInfo[];
}

export function BingoDebug() {
  const { address, isConnected } = useAccount();
  const chainId = useChainId();
  const { data: blockNumber } = useBlockNumber();
  const { sessionCount, getSessionInfo, createGame, isLoading } = useBingoContract();
  const { events } = useBingoEvents();
  const [debugInfo, setDebugInfo] = useState<DebugInfo | null>(null);
  const [testGameTitle, setTestGameTitle] = useState('Test Game Debug');
  const [isMounted, setIsMounted] = useState(false);

  // Fix hydration mismatch by ensuring client-side rendering
  useEffect(() => {
    setIsMounted(true);
  }, []);

  // Test function to create a session
  const handleCreateTestGame = async () => {
    try {
      console.log('🎮 Creating test game...');
      const tx = await createGame(testGameTitle, "0", "0x0000000000000000000000000000000000000000");
      console.log('✅ Test game created:', tx);
    } catch (error) {
      console.error('❌ Error creating test game:', error);
      alert(`Error: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  };

  // Fetch debug info
  const fetchDebugInfo = useCallback(async () => {
    if (!address) return;

    try {
      const info: DebugInfo = {
        network: {
          chainId,
          blockNumber: blockNumber?.toString(),
          isConnected,
          address: address,
        },
        contract: {
          sessionCount,
          contractAddress: process.env.NEXT_PUBLIC_BINGO_CONTRACT_ADDRESS || '',
        },
        events: {
          sessionCreated: events.sessionCreated.length,
          playersJoined: events.playersJoined.length,
          prizesDeposited: events.prizesDeposited.length,
        },
        sessions: [],
      };

      // Try to get last few sessions
      for (let i = Math.max(1, sessionCount - 2); i <= sessionCount; i++) {
        try {
          const sessionInfo = await getSessionInfo(i);
          if (sessionInfo) {
            info.sessions.push({
              id: i,
              gameTitle: sessionInfo.gameTitle,
              creator: sessionInfo.creator,
              currentPlayers: sessionInfo.currentPlayers,
              maxPlayers: sessionInfo.maxPlayers,
              entryFee: formatEther(sessionInfo.entryFee),
              totalPrizePool: formatEther(sessionInfo.totalPrizePool),
              isActive: sessionInfo.isActive,
            });
          }
        } catch (error) {
          console.error(`Error getting session ${i}:`, error);
        }
      }

      setDebugInfo(info);
    } catch (error) {
      console.error('Error fetching debug info:', error);
    }
  }, [address, chainId, blockNumber, isConnected, sessionCount, events, getSessionInfo]);

  useEffect(() => {
    if (address && isMounted) {
      fetchDebugInfo();
    }
  }, [address, sessionCount, blockNumber, events, isMounted, fetchDebugInfo]);

  // Prevent hydration mismatch by not rendering until mounted
  if (!isMounted) {
    return <div className="bg-gray-500/10 border border-gray-500/20 rounded-xl p-4 mb-6">
      <div className="text-gray-400 text-sm">Loading debug panel...</div>
    </div>;
  }

  if (!isConnected) {
    return (
      <div className="bg-red-500/10 border border-red-500/20 rounded-xl p-4 mb-6">
        <h3 className="text-red-400 font-medium mb-2">❌ Debug Panel - No Wallet Connected</h3>
        <p className="text-red-300 text-sm">Connect your wallet to see debug information</p>
      </div>
    );
  }

  return (
    <div className="bg-blue-500/10 border border-blue-500/20 rounded-xl p-4 mb-6">
      <div className="flex justify-between items-center mb-4">
        <h3 className="text-blue-400 font-medium">🔧 Debug Panel</h3>
        <div className="flex gap-2">
          <Button 
            onClick={fetchDebugInfo} 
            variant="secondary" 
            className="text-xs px-3 py-1"
          >
            Refresh
          </Button>
          <Button 
            onClick={handleCreateTestGame} 
            variant="primary" 
            disabled={isLoading}
            className="text-xs px-3 py-1"
          >
            {isLoading ? 'Creating...' : 'Create Test Game'}
          </Button>
        </div>
      </div>

      <div className="space-y-3 text-xs">
        {/* Network Info */}
        <div>
          <div className="text-blue-300 font-medium mb-1">Network Status:</div>
          <div className="text-blue-200 space-y-1 pl-2">
            <div>Chain ID: {chainId}</div>
            <div>Block: {blockNumber?.toString() || 'Loading...'}</div>
            <div>Address: {address?.slice(0, 10)}...{address?.slice(-8)}</div>
            <div>Connected: {isConnected ? '✅' : '❌'}</div>
          </div>
        </div>

        {/* Contract Info */}
        <div>
          <div className="text-blue-300 font-medium mb-1">Contract Status:</div>
          <div className="text-blue-200 space-y-1 pl-2">
            <div>Address: {process.env.NEXT_PUBLIC_BINGO_CONTRACT_ADDRESS}</div>
            <div>Session Count: {sessionCount}</div>
          </div>
        </div>

        {/* Events Info */}
        <div>
          <div className="text-blue-300 font-medium mb-1">Events Captured:</div>
          <div className="text-blue-200 space-y-1 pl-2">
            <div>SessionCreated: {events.sessionCreated.length}</div>
            <div>PlayerJoined: {events.playersJoined.length}</div>
            <div>PrizeDeposited: {events.prizesDeposited.length}</div>
          </div>
        </div>

        {/* Recent Sessions */}
        {debugInfo?.sessions && debugInfo.sessions.length > 0 && (
          <div>
            <div className="text-blue-300 font-medium mb-1">Recent Sessions:</div>
            <div className="text-blue-200 space-y-1 pl-2 max-h-32 overflow-y-auto">
              {debugInfo.sessions.map((session) => (
                <div key={session.id} className="border-l border-blue-500/30 pl-2">
                  <div>#{session.id}: &quot;{session.gameTitle}&quot;</div>
                  <div>Creator: {session.creator.slice(0, 8)}...{session.creator.slice(-6)}</div>
                  <div>Players: {session.currentPlayers}/{session.maxPlayers}</div>
                  <div>Entry Fee: {session.entryFee} MON</div>
                  <div>Status: {session.isActive ? '🟢 Active' : '🔴 Inactive'}</div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Test Input */}
        <div>
          <div className="text-blue-300 font-medium mb-1">Test Game Creation:</div>
          <div className="flex gap-2">
            <input
              type="text"
              value={testGameTitle}
              onChange={(e) => setTestGameTitle(e.target.value)}
              className="flex-1 bg-blue-900/20 border border-blue-600/30 rounded px-2 py-1 text-blue-100 text-xs"
              placeholder="Enter game title..."
            />
          </div>
        </div>
      </div>
    </div>
  );
}