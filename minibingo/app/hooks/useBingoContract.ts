"use client";

import { useState, useCallback } from 'react';
import { useAccount, useWriteContract, useReadContract, useConfig } from 'wagmi';
import { parseEther, formatEther, Address } from 'viem';
import { readContract } from '@wagmi/core';

const BINGO_CONTRACT_ADDRESS = (process.env.NEXT_PUBLIC_BINGO_CONTRACT_ADDRESS || '0x2D73e5a6980CC47C5F3316B49FBaC6bEC51aF627') as Address;

const BINGO_ABI = [
  {
    "inputs": [],
    "stateMutability": "nonpayable",
    "type": "constructor"
  },
  {
    "inputs": [
      {
        "internalType": "address",
        "name": "owner",
        "type": "address"
      }
    ],
    "name": "OwnableInvalidOwner",
    "type": "error"
  },
  {
    "inputs": [
      {
        "internalType": "address",
        "name": "account",
        "type": "address"
      }
    ],
    "name": "OwnableUnauthorizedAccount",
    "type": "error"
  },
  {
    "inputs": [],
    "name": "ReentrancyGuardReentrantCall",
    "type": "error"
  },
  {
    "anonymous": false,
    "inputs": [
      {
        "indexed": true,
        "internalType": "address",
        "name": "previousOwner",
        "type": "address"
      },
      {
        "indexed": true,
        "internalType": "address",
        "name": "newOwner",
        "type": "address"
      }
    ],
    "name": "OwnershipTransferred",
    "type": "event"
  },
  {
    "anonymous": false,
    "inputs": [
      {
        "indexed": true,
        "internalType": "uint256",
        "name": "sessionId",
        "type": "uint256"
      },
      {
        "indexed": false,
        "internalType": "address",
        "name": "player",
        "type": "address"
      }
    ],
    "name": "PlayerJoined",
    "type": "event"
  },
  {
    "anonymous": false,
    "inputs": [
      {
        "indexed": true,
        "internalType": "uint256",
        "name": "sessionId",
        "type": "uint256"
      },
      {
        "indexed": false,
        "internalType": "address",
        "name": "sponsor",
        "type": "address"
      },
      {
        "indexed": false,
        "internalType": "uint256",
        "name": "amount",
        "type": "uint256"
      }
    ],
    "name": "PrizeDeposited",
    "type": "event"
  },
  {
    "anonymous": false,
    "inputs": [
      {
        "indexed": true,
        "internalType": "uint256",
        "name": "sessionId",
        "type": "uint256"
      },
      {
        "indexed": false,
        "internalType": "uint256",
        "name": "totalDistributed",
        "type": "uint256"
      }
    ],
    "name": "PrizesDistributed",
    "type": "event"
  },
  {
    "anonymous": false,
    "inputs": [
      {
        "indexed": true,
        "internalType": "uint256",
        "name": "sessionId",
        "type": "uint256"
      },
      {
        "indexed": false,
        "internalType": "address",
        "name": "creator",
        "type": "address"
      },
      {
        "indexed": false,
        "internalType": "address",
        "name": "tokenAddress",
        "type": "address"
      },
      {
        "indexed": false,
        "internalType": "uint256",
        "name": "entryFee",
        "type": "uint256"
      },
      {
        "indexed": false,
        "internalType": "string",
        "name": "title",
        "type": "string"
      }
    ],
    "name": "SessionCreated",
    "type": "event"
  },
  {
    "anonymous": false,
    "inputs": [
      {
        "indexed": true,
        "internalType": "uint256",
        "name": "sessionId",
        "type": "uint256"
      }
    ],
    "name": "SessionStarted",
    "type": "event"
  },
  {
    "anonymous": false,
    "inputs": [
      {
        "indexed": true,
        "internalType": "uint256",
        "name": "sessionId",
        "type": "uint256"
      },
      {
        "indexed": false,
        "internalType": "address",
        "name": "winner",
        "type": "address"
      },
      {
        "indexed": false,
        "internalType": "uint256",
        "name": "position",
        "type": "uint256"
      }
    ],
    "name": "WinnerRegistered",
    "type": "event"
  },
  {
    "inputs": [
      {
        "internalType": "address",
        "name": "_tokenAddress",
        "type": "address"
      },
      {
        "internalType": "uint256",
        "name": "_entryFee",
        "type": "uint256"
      },
      {
        "internalType": "string",
        "name": "_gameTitle",
        "type": "string"
      }
    ],
    "name": "createSession",
    "outputs": [
      {
        "internalType": "uint256",
        "name": "",
        "type": "uint256"
      }
    ],
    "stateMutability": "nonpayable",
    "type": "function"
  },
  {
    "inputs": [
      {
        "internalType": "uint256",
        "name": "_sessionId",
        "type": "uint256"
      }
    ],
    "name": "depositPrizeNative",
    "outputs": [],
    "stateMutability": "payable",
    "type": "function"
  },
  {
    "inputs": [
      {
        "internalType": "uint256",
        "name": "_sessionId",
        "type": "uint256"
      },
      {
        "internalType": "uint256",
        "name": "_amount",
        "type": "uint256"
      }
    ],
    "name": "depositPrizeToken",
    "outputs": [],
    "stateMutability": "nonpayable",
    "type": "function"
  },
  {
    "inputs": [
      {
        "internalType": "uint256",
        "name": "_sessionId",
        "type": "uint256"
      }
    ],
    "name": "finishSessionAndDistribute",
    "outputs": [],
    "stateMutability": "nonpayable",
    "type": "function"
  },
  {
    "inputs": [],
    "name": "gameConfig",
    "outputs": [
      {
        "internalType": "uint256",
        "name": "maxPlayersPerSession",
        "type": "uint256"
      },
      {
        "internalType": "uint256",
        "name": "minPrizeToStart",
        "type": "uint256"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [
      {
        "internalType": "uint256",
        "name": "",
        "type": "uint256"
      }
    ],
    "name": "gameSessions",
    "outputs": [
      {
        "internalType": "address",
        "name": "creator",
        "type": "address"
      },
      {
        "internalType": "uint256",
        "name": "entryFee",
        "type": "uint256"
      },
      {
        "internalType": "address",
        "name": "tokenAddress",
        "type": "address"
      },
      {
        "internalType": "uint256",
        "name": "totalPrizePool",
        "type": "uint256"
      },
      {
        "internalType": "uint256",
        "name": "maxPlayers",
        "type": "uint256"
      },
      {
        "internalType": "uint256",
        "name": "currentPlayers",
        "type": "uint256"
      },
      {
        "internalType": "bool",
        "name": "isActive",
        "type": "bool"
      },
      {
        "internalType": "bool",
        "name": "isFinished",
        "type": "bool"
      },
      {
        "internalType": "uint256",
        "name": "createdAt",
        "type": "uint256"
      },
      {
        "internalType": "string",
        "name": "gameTitle",
        "type": "string"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [
      {
        "internalType": "uint256",
        "name": "_sessionId",
        "type": "uint256"
      }
    ],
    "name": "getSessionInfo",
    "outputs": [
      {
        "internalType": "address",
        "name": "creator",
        "type": "address"
      },
      {
        "internalType": "string",
        "name": "gameTitle",
        "type": "string"
      },
      {
        "internalType": "uint256",
        "name": "entryFee",
        "type": "uint256"
      },
      {
        "internalType": "address",
        "name": "tokenAddress",
        "type": "address"
      },
      {
        "internalType": "uint256",
        "name": "totalPrizePool",
        "type": "uint256"
      },
      {
        "internalType": "uint256",
        "name": "currentPlayers",
        "type": "uint256"
      },
      {
        "internalType": "uint256",
        "name": "maxPlayers",
        "type": "uint256"
      },
      {
        "internalType": "bool",
        "name": "isActive",
        "type": "bool"
      },
      {
        "internalType": "bool",
        "name": "isFinished",
        "type": "bool"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [
      {
        "internalType": "uint256",
        "name": "_sessionId",
        "type": "uint256"
      }
    ],
    "name": "getSessionPlayers",
    "outputs": [
      {
        "internalType": "address[]",
        "name": "",
        "type": "address[]"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [
      {
        "internalType": "uint256",
        "name": "_sessionId",
        "type": "uint256"
      }
    ],
    "name": "getSessionSponsors",
    "outputs": [
      {
        "internalType": "address[]",
        "name": "sponsors",
        "type": "address[]"
      },
      {
        "internalType": "uint256[]",
        "name": "deposits",
        "type": "uint256[]"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [
      {
        "internalType": "uint256",
        "name": "_sessionId",
        "type": "uint256"
      }
    ],
    "name": "getSessionWinners",
    "outputs": [
      {
        "internalType": "address[]",
        "name": "",
        "type": "address[]"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [
      {
        "internalType": "uint256",
        "name": "_sessionId",
        "type": "uint256"
      },
      {
        "internalType": "address",
        "name": "_player",
        "type": "address"
      }
    ],
    "name": "isPlayerInSession",
    "outputs": [
      {
        "internalType": "bool",
        "name": "",
        "type": "bool"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [
      {
        "internalType": "uint256",
        "name": "_sessionId",
        "type": "uint256"
      }
    ],
    "name": "joinSession",
    "outputs": [],
    "stateMutability": "nonpayable",
    "type": "function"
  },
  {
    "inputs": [
      {
        "internalType": "uint256",
        "name": "_sessionId",
        "type": "uint256"
      }
    ],
    "name": "joinSessionWithNative",
    "outputs": [],
    "stateMutability": "payable",
    "type": "function"
  },
  {
    "inputs": [],
    "name": "owner",
    "outputs": [
      {
        "internalType": "address",
        "name": "",
        "type": "address"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [
      {
        "internalType": "address",
        "name": "",
        "type": "address"
      }
    ],
    "name": "playerCurrentSession",
    "outputs": [
      {
        "internalType": "uint256",
        "name": "",
        "type": "uint256"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [
      {
        "internalType": "uint256",
        "name": "_sessionId",
        "type": "uint256"
      },
      {
        "internalType": "address",
        "name": "_winner",
        "type": "address"
      }
    ],
    "name": "registerWinner",
    "outputs": [],
    "stateMutability": "nonpayable",
    "type": "function"
  },
  {
    "inputs": [],
    "name": "sessionCounter",
    "outputs": [
      {
        "internalType": "uint256",
        "name": "",
        "type": "uint256"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [
      {
        "internalType": "uint256",
        "name": "_sessionId",
        "type": "uint256"
      }
    ],
    "name": "startSession",
    "outputs": [],
    "stateMutability": "nonpayable",
    "type": "function"
  }
] as const;

export interface GameSession {
  id: number;
  creator: Address;
  gameTitle: string;
  entryFee: bigint;
  tokenAddress: Address;
  totalPrizePool: bigint;
  currentPlayers: number;
  maxPlayers: number;
  isActive: boolean;
  isFinished: boolean;
}

export interface GameSponsors {
  sponsors: Address[];
  deposits: bigint[];
}

export function useBingoContract() {
  const { address } = useAccount();
  const { writeContract, isPending: isWritePending } = useWriteContract();
  const config = useConfig();
  const [isLoading, setIsLoading] = useState(false);

  // Read session counter from contract
  const { data: sessionCountData } = useReadContract({
    address: BINGO_CONTRACT_ADDRESS,
    abi: BINGO_ABI,
    functionName: 'sessionCounter',
  });

  // Read current player session
  const { data: currentSessionData } = useReadContract({
    address: BINGO_CONTRACT_ADDRESS,
    abi: BINGO_ABI,
    functionName: 'playerCurrentSession',
    args: address ? [address] : undefined,
  });

  const sessionCount = Number(sessionCountData || 0);
  const currentSession = Number(currentSessionData || 0);

  // Get session info from contract
  const getSessionInfo = useCallback(async (sessionId: number): Promise<GameSession | null> => {
    try {
      console.log(`📋 Getting session info for session ${sessionId} from blockchain`);

      // Try to get real data from contract first
      try {
        const sessionData = await readContract(config, {
          address: BINGO_CONTRACT_ADDRESS,
          abi: BINGO_ABI,
          functionName: 'getSessionInfo',
          args: [BigInt(sessionId)],
        });

        if (sessionData && sessionData.length >= 9) {
          const [creator, gameTitle, entryFee, tokenAddress, totalPrizePool, currentPlayers, maxPlayers, isActive, isFinished] = sessionData;
          
          console.log(`✅ Real blockchain data for session ${sessionId}:`, {
            creator, gameTitle, entryFee: entryFee.toString(), tokenAddress, 
            totalPrizePool: totalPrizePool.toString(), currentPlayers, maxPlayers, isActive, isFinished
          });

          return {
            id: sessionId,
            creator: creator as Address,
            gameTitle: gameTitle as string,
            entryFee: entryFee as bigint,
            tokenAddress: tokenAddress as Address,
            totalPrizePool: totalPrizePool as bigint,
            currentPlayers: Number(currentPlayers),
            maxPlayers: Number(maxPlayers),
            isActive: isActive as boolean,
            isFinished: isFinished as boolean,
          };
        }
      } catch (contractError) {
        console.log(`⚠️ Contract read failed for session ${sessionId}, using fallback:`, contractError);
      }

      // Fallback to mock data for demo purposes
      const mockGames = [
        {
          id: 1,
          creator: '0x1234567890123456789012345678901234567890' as Address,
          gameTitle: 'Bingo de Viernes',
          entryFee: BigInt(0), // Free game
          tokenAddress: '0x0000000000000000000000000000000000000000' as Address,
          totalPrizePool: BigInt('45000000000000000000'), // 45 MON
          currentPlayers: 8,
          maxPlayers: 50,
          isActive: true,
          isFinished: false,
        },
        {
          id: 2,
          creator: '0x5678567890123456789012345678901234567890' as Address,
          gameTitle: 'USDC Tournament',
          entryFee: BigInt('5000000'), // 5 USDC (6 decimals)
          tokenAddress: '0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913' as Address, // USDC
          totalPrizePool: BigInt('125000000'), // 125 USDC
          currentPlayers: 23,
          maxPlayers: 50,
          isActive: true,
          isFinished: false,
        },
        {
          id: 3,
          creator: '0xabcdabcd1234567890123456789012345678cd90' as Address,
          gameTitle: 'Weekend Special',
          entryFee: BigInt('500000000000000000'), // 0.5 MON entry fee
          tokenAddress: '0x0000000000000000000000000000000000000000' as Address,
          totalPrizePool: BigInt('7250000000000000000'), // 7.25 MON
          currentPlayers: 15,
          maxPlayers: 50,
          isActive: true,
          isFinished: false,
        },
        {
          id: 4,
          creator: address || ('0xefghefgh1234567890123456789012345678gh90' as Address),
          gameTitle: 'Mi Primera Partida',
          entryFee: BigInt(0), // Free game
          tokenAddress: '0x0000000000000000000000000000000000000000' as Address,
          totalPrizePool: BigInt('2000000000000000000'), // 2 MON
          currentPlayers: 3,
          maxPlayers: 50,
          isActive: true,
          isFinished: false,
        },
        {
          id: 5,
          creator: '0xdemodemodemodemo123456789012345678demo90' as Address,
          gameTitle: 'Mega Jackpot Bingo',
          entryFee: BigInt('2000000000000000000'), // 2 MON entry fee
          tokenAddress: '0x0000000000000000000000000000000000000000' as Address,
          totalPrizePool: BigInt('100000000000000000000'), // 100 MON
          currentPlayers: 42,
          maxPlayers: 50,
          isActive: true,
          isFinished: false,
        },
      ];

      return mockGames.find(game => game.id === sessionId) || null;
    } catch (error) {
      console.error('Error getting session info:', error);
      return null;
    }
  }, [address, config]);

  // Get session players from contract
  const getSessionPlayers = useCallback(async (sessionId: number): Promise<Address[]> => {
    try {
      const players = await readContract(config, {
        address: BINGO_CONTRACT_ADDRESS,
        abi: BINGO_ABI,
        functionName: 'getSessionPlayers',
        args: [BigInt(sessionId)],
      });
      console.log(`👥 Players for session ${sessionId}:`, players);
      return players as Address[];
    } catch (error) {
      console.error('Error getting session players:', error);
      return [];
    }
  }, [config]);

  // Get session sponsors from contract
  const getSessionSponsors = useCallback(async (sessionId: number): Promise<GameSponsors> => {
    try {
      const sponsorsData = await readContract(config, {
        address: BINGO_CONTRACT_ADDRESS,
        abi: BINGO_ABI,
        functionName: 'getSessionSponsors',
        args: [BigInt(sessionId)],
      });
      
      if (sponsorsData && Array.isArray(sponsorsData) && sponsorsData.length >= 2) {
        const [sponsors, deposits] = sponsorsData;
        console.log(`💰 Sponsors for session ${sessionId}:`, { sponsors, deposits });
        return {
          sponsors: sponsors as Address[],
          deposits: deposits as bigint[],
        };
      }
      
      return { sponsors: [], deposits: [] };
    } catch (error) {
      console.error('Error getting session sponsors:', error);
      return { sponsors: [], deposits: [] };
    }
  }, [config]);

  // Get session winners from contract
  const getSessionWinners = useCallback(async (sessionId: number): Promise<Address[]> => {
    try {
      const winners = await readContract(config, {
        address: BINGO_CONTRACT_ADDRESS,
        abi: BINGO_ABI,
        functionName: 'getSessionWinners',
        args: [BigInt(sessionId)],
      });
      console.log(`🏆 Winners for session ${sessionId}:`, winners);
      return winners as Address[];
    } catch (error) {
      console.error('Error getting session winners:', error);
      return [];
    }
  }, [config]);

  // Check if player is in session
  const checkPlayerInSession = useCallback(async (sessionId: number, playerAddress: Address): Promise<boolean> => {
    try {
      const isInSession = await readContract(config, {
        address: BINGO_CONTRACT_ADDRESS,
        abi: BINGO_ABI,
        functionName: 'isPlayerInSession',
        args: [BigInt(sessionId), playerAddress],
      });
      return isInSession as boolean;
    } catch (error) {
      console.error('Error checking if player is in session:', error);
      return false;
    }
  }, [config]);

  // Create new game session on blockchain
  const createGame = useCallback(async (
    gameTitle: string,
    entryFee: string = "0",
    tokenAddress: string = "0x0000000000000000000000000000000000000000"
  ) => {
    if (!address) throw new Error('No wallet connected');

    setIsLoading(true);
    try {
      console.log(`🚀 Creating game on blockchain: "${gameTitle}", Entry: ${entryFee}, Token: ${tokenAddress}`);
      console.log(`📍 Contract Address: ${BINGO_CONTRACT_ADDRESS}`);
      console.log(`👤 Creator Address: ${address}`);
      
      const entryFeeWei = parseEther(entryFee);
      
      const tx = await writeContract({
        address: BINGO_CONTRACT_ADDRESS,
        abi: BINGO_ABI,
        functionName: 'createSession',
        args: [tokenAddress as Address, entryFeeWei, gameTitle],
      });
      
      console.log(`✅ Game creation transaction sent: ${tx}`);
      
      // Wait a moment and then check if session was created
      setTimeout(async () => {
        try {
          const newSessionCount = await readContract(config, {
            address: BINGO_CONTRACT_ADDRESS,
            abi: BINGO_ABI,
            functionName: 'sessionCounter',
          });
          console.log(`📊 New session count after creation: ${newSessionCount}`);
          
          // Try to get info for the latest session
          const latestSessionInfo = await getSessionInfo(Number(newSessionCount));
          console.log(`🎮 Latest session info:`, latestSessionInfo);
        } catch (checkError) {
          console.error('Error checking session after creation:', checkError);
        }
      }, 3000);
      
      return tx;
    } catch (error) {
      console.error('❌ Error creating game on blockchain:', error);
      console.error('Error details:', error);
      throw error;
    } finally {
      setIsLoading(false);
    }
  }, [address, writeContract, config, getSessionInfo]);

  // Join game with native MON
  const joinGameNative = useCallback(async (sessionId: number, entryFeeAmount: string) => {
    if (!address) throw new Error('No wallet connected');

    setIsLoading(true);
    try {
      console.log(`🎯 Joining session ${sessionId} with ${entryFeeAmount} MON`);
      
      const entryFeeWei = parseEther(entryFeeAmount);
      
      const tx = await writeContract({
        address: BINGO_CONTRACT_ADDRESS,
        abi: BINGO_ABI,
        functionName: 'joinSessionWithNative',
        args: [BigInt(sessionId)],
        value: entryFeeWei,
      });
      
      console.log(`✅ Join game transaction sent: ${tx}`);
      return tx;
    } catch (error) {
      console.error('❌ Error joining game on blockchain:', error);
      throw error;
    } finally {
      setIsLoading(false);
    }
  }, [address, writeContract]);

  // Join game with ERC20 tokens
  const joinGameToken = useCallback(async (sessionId: number) => {
    if (!address) throw new Error('No wallet connected');

    setIsLoading(true);
    try {
      console.log(`🪙 Joining session ${sessionId} with ERC20 tokens`);
      
      const tx = await writeContract({
        address: BINGO_CONTRACT_ADDRESS,
        abi: BINGO_ABI,
        functionName: 'joinSession',
        args: [BigInt(sessionId)],
      });
      
      console.log(`✅ Join with token transaction sent: ${tx}`);
      return tx;
    } catch (error) {
      console.error('❌ Error joining game with token:', error);
      throw error;
    } finally {
      setIsLoading(false);
    }
  }, [address, writeContract]);

  // Deposit prize with native MON
  const depositPrizeNative = useCallback(async (sessionId: number, amount: string) => {
    if (!address) throw new Error('No wallet connected');

    setIsLoading(true);
    try {
      console.log(`💰 Depositing ${amount} MON as prize for session ${sessionId}`);
      
      const amountWei = parseEther(amount);
      
      const tx = await writeContract({
        address: BINGO_CONTRACT_ADDRESS,
        abi: BINGO_ABI,
        functionName: 'depositPrizeNative',
        args: [BigInt(sessionId)],
        value: amountWei,
      });
      
      console.log(`✅ Prize deposit transaction sent: ${tx}`);
      return tx;
    } catch (error) {
      console.error('❌ Error depositing prize:', error);
      throw error;
    } finally {
      setIsLoading(false);
    }
  }, [address, writeContract]);

  // Start game session
  const startGame = useCallback(async (sessionId: number) => {
    if (!address) throw new Error('No wallet connected');

    setIsLoading(true);
    try {
      console.log(`🚀 Starting game session ${sessionId} on blockchain...`);
      console.log(`👤 Game creator/starter: ${address}`);
      
      const tx = await writeContract({
        address: BINGO_CONTRACT_ADDRESS,
        abi: BINGO_ABI,
        functionName: 'startSession',
        args: [BigInt(sessionId)],
      });
      
      console.log(`✅ Game start transaction sent: ${tx}`);
      return tx;
    } catch (error) {
      console.error('❌ Error starting game on blockchain:', error);
      throw error;
    } finally {
      setIsLoading(false);
    }
  }, [address, writeContract]);

  // Register winner on blockchain
  const registerWinner = useCallback(async (sessionId: number, winner: Address) => {
    if (!address) throw new Error('No wallet connected');

    setIsLoading(true);
    try {
      console.log(`🏆 Registering winner ${winner.slice(-6)} for session ${sessionId}`);
      
      const tx = await writeContract({
        address: BINGO_CONTRACT_ADDRESS,
        abi: BINGO_ABI,
        functionName: 'registerWinner',
        args: [BigInt(sessionId), winner],
      });
      
      console.log(`✅ Winner registration transaction sent: ${tx}`);
      return tx;
    } catch (error) {
      console.error('❌ Error registering winner on blockchain:', error);
      throw error;
    } finally {
      setIsLoading(false);
    }
  }, [address, writeContract]);

  // Finish game and distribute prizes on blockchain
  const finishGame = useCallback(async (sessionId: number) => {
    if (!address) throw new Error('No wallet connected');

    setIsLoading(true);
    try {
      console.log(`🎯 Finishing session ${sessionId} and distributing prizes via smart contract`);
      
      const tx = await writeContract({
        address: BINGO_CONTRACT_ADDRESS,
        abi: BINGO_ABI,
        functionName: 'finishSessionAndDistribute',
        args: [BigInt(sessionId)],
      });
      
      console.log(`✅ Game finish & distribution transaction sent: ${tx}`);
      return tx;
    } catch (error) {
      console.error('❌ Error finishing game and distributing prizes:', error);
      throw error;
    } finally {
      setIsLoading(false);
    }
  }, [address, writeContract]);

  return {
    // Data
    sessionCount: Number(sessionCount || 0),
    currentSession: Number(currentSession || 0),
    
    // Loading states
    isLoading: isLoading || isWritePending,
    
    // Functions
    getSessionInfo,
    getSessionPlayers,
    getSessionSponsors,
    getSessionWinners,
    checkPlayerInSession,
    createGame,
    joinGameNative,
    joinGameToken,
    depositPrizeNative,
    startGame,
    registerWinner,
    finishGame,
    
    // Utilities
    formatEther,
    parseEther,
  };
}