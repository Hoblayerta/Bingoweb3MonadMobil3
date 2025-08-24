"use client";

import React, { useState, useEffect } from 'react';
import { useAccount } from 'wagmi';
import { useBingoContract } from '../hooks/useBingoContract';
import { useBingoEvents } from '../hooks/useBingoEvents';
import { Button } from './DemoComponents';

export function SmartContractTester() {
  const { address } = useAccount();
  const { 
    sessionCount, 
    currentSession,
    getSessionInfo,
    createGame,
    joinGameNative,
    startGame,
    registerWinner,
    finishGame,
    depositPrizeNative,
    isLoading 
  } = useBingoContract();
  
  const { events } = useBingoEvents();
  
  const [testSessionId, setTestSessionId] = useState(1);
  const [testResults, setTestResults] = useState<string[]>([]);
  const [isMounted, setIsMounted] = useState(false);

  // Fix hydration mismatch by ensuring client-side rendering
  useEffect(() => {
    setIsMounted(true);
  }, []);

  const addResult = (result: string) => {
    setTestResults(prev => [...prev, `${new Date().toLocaleTimeString()}: ${result}`]);
  };

  const runFullBingoFlow = async () => {
    if (!address) {
      addResult('❌ No wallet connected');
      return;
    }

    addResult('🚀 STARTING FULL BINGO SMART CONTRACT TEST');
    
    try {
      // 1. Create Game
      addResult('1️⃣ Creating new game...');
      const createTx = await createGame('Test Smart Contract Game', '0', '0x0000000000000000000000000000000000000000');
      addResult(`✅ Game created: ${createTx}`);
      
      await new Promise(resolve => setTimeout(resolve, 3000)); // Wait for transaction
      
      // 2. Get session info
      const newSessionId = sessionCount + 1;
      setTestSessionId(newSessionId);
      addResult(`2️⃣ Getting info for session ${newSessionId}...`);
      const sessionInfo = await getSessionInfo(newSessionId);
      // Convert BigInt values to strings for JSON serialization
      const sessionInfoForDisplay = sessionInfo ? {
        ...sessionInfo,
        entryFee: sessionInfo.entryFee?.toString(),
        totalPrizePool: sessionInfo.totalPrizePool?.toString(),
      } : null;
      addResult(`✅ Session info: ${JSON.stringify(sessionInfoForDisplay, null, 2)}`);
      
      // 3. Deposit Prize
      addResult('3️⃣ Depositing prize...');
      const depositTx = await depositPrizeNative(newSessionId, '1.0');
      addResult(`✅ Prize deposited: ${depositTx}`);
      
      await new Promise(resolve => setTimeout(resolve, 3000));
      
      // 4. Join Game
      addResult('4️⃣ Joining game...');
      const joinTx = await joinGameNative(newSessionId, '0');
      addResult(`✅ Joined game: ${joinTx}`);
      
      await new Promise(resolve => setTimeout(resolve, 3000));
      
      // 5. Start Game
      addResult('5️⃣ Starting game...');
      const startTx = await startGame(newSessionId);
      addResult(`✅ Game started: ${startTx}`);
      
      await new Promise(resolve => setTimeout(resolve, 3000));
      
      // 6. Register Winner (simulate)
      addResult('6️⃣ Registering winner (simulated)...');
      const winnerTx = await registerWinner(newSessionId, address);
      addResult(`✅ Winner registered: ${winnerTx}`);
      
      await new Promise(resolve => setTimeout(resolve, 3000));
      
      // 7. Finish Game & Distribute Prizes
      addResult('7️⃣ Finishing game and distributing prizes...');
      const finishTx = await finishGame(newSessionId);
      addResult(`✅ Game finished & prizes distributed: ${finishTx}`);
      
      addResult('🎉 FULL BINGO FLOW COMPLETED SUCCESSFULLY!');
      
    } catch (error) {
      addResult(`❌ Error during test: ${error instanceof Error ? error.message : 'Unknown error'}`);
      console.error('Full flow test error:', error);
    }
  };

  const testCreateGame = async () => {
    try {
      addResult('Creating test game...');
      const tx = await createGame('Quick Test Game', '0.1', '0x0000000000000000000000000000000000000000');
      addResult(`✅ Game created: ${tx}`);
    } catch (error) {
      addResult(`❌ Create game failed: ${error instanceof Error ? error.message : 'Unknown'}`);
    }
  };

  const testJoinGame = async () => {
    try {
      addResult(`Joining session ${testSessionId}...`);
      const tx = await joinGameNative(testSessionId, '0.1');
      addResult(`✅ Joined game: ${tx}`);
    } catch (error) {
      addResult(`❌ Join game failed: ${error instanceof Error ? error.message : 'Unknown'}`);
    }
  };

  const testStartGame = async () => {
    try {
      addResult(`Starting session ${testSessionId}...`);
      const tx = await startGame(testSessionId);
      addResult(`✅ Game started: ${tx}`);
    } catch (error) {
      addResult(`❌ Start game failed: ${error instanceof Error ? error.message : 'Unknown'}`);
    }
  };

  const testFinishGame = async () => {
    try {
      addResult(`Finishing session ${testSessionId}...`);
      const tx = await finishGame(testSessionId);
      addResult(`✅ Game finished: ${tx}`);
    } catch (error) {
      addResult(`❌ Finish game failed: ${error instanceof Error ? error.message : 'Unknown'}`);
    }
  };

  // Prevent hydration mismatch by not rendering until mounted
  if (!isMounted) {
    return <div className="bg-purple-500/10 border border-purple-500/20 rounded-xl p-4 mb-6">
      <div className="text-purple-400 text-sm">Loading smart contract tester...</div>
    </div>;
  }

  if (!address) {
    return (
      <div className="bg-purple-500/10 border border-purple-500/20 rounded-xl p-4 mb-6">
        <h3 className="text-purple-400 font-medium mb-2">🔧 Smart Contract Tester</h3>
        <p className="text-purple-300 text-sm">Connect your wallet to test smart contract functions</p>
      </div>
    );
  }

  return (
    <div className="bg-purple-500/10 border border-purple-500/20 rounded-xl p-4 mb-6">
      <div className="flex justify-between items-center mb-4">
        <h3 className="text-purple-400 font-medium">🧪 Smart Contract Function Tester</h3>
        <div className="text-xs text-purple-300">
          Sessions: {sessionCount} | Current: {currentSession} | Events: {events.sessionCreated.length}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2 mb-4">
        <div>
          <label className="block text-xs text-purple-300 mb-1">Test Session ID:</label>
          <input
            type="number"
            value={testSessionId}
            onChange={(e) => setTestSessionId(parseInt(e.target.value) || 1)}
            className="w-full px-2 py-1 text-xs bg-purple-900/20 border border-purple-600/30 rounded text-purple-100"
          />
        </div>
        <Button
          onClick={runFullBingoFlow}
          variant="primary"
          disabled={isLoading}
          className="text-xs px-3 py-1"
        >
          🚀 Run Full Flow Test
        </Button>
      </div>

      <div className="grid grid-cols-4 gap-2 mb-4">
        <Button onClick={testCreateGame} disabled={isLoading} variant="secondary" className="text-xs px-2 py-1">
          Create Game
        </Button>
        <Button onClick={testJoinGame} disabled={isLoading} variant="secondary" className="text-xs px-2 py-1">
          Join Game
        </Button>
        <Button onClick={testStartGame} disabled={isLoading} variant="secondary" className="text-xs px-2 py-1">
          Start Game
        </Button>
        <Button onClick={testFinishGame} disabled={isLoading} variant="secondary" className="text-xs px-2 py-1">
          Finish Game
        </Button>
      </div>

      {/* Test Results */}
      <div className="bg-purple-900/20 border border-purple-600/20 rounded p-3 max-h-64 overflow-y-auto">
        <div className="text-xs text-purple-300 space-y-1">
          {testResults.length === 0 ? (
            <div>Click buttons above to test smart contract functions...</div>
          ) : (
            testResults.map((result, index) => (
              <div key={index} className="font-mono">{result}</div>
            ))
          )}
        </div>
      </div>

      <Button
        onClick={() => setTestResults([])}
        variant="ghost"
        className="mt-2 text-xs px-2 py-1"
      >
        Clear Results
      </Button>
    </div>
  );
}