"use client";

import { useState, useCallback } from 'react';
import { useWatchContractEvent } from 'wagmi';
import { Address } from 'viem';

const BINGO_CONTRACT_ADDRESS = (process.env.NEXT_PUBLIC_BINGO_CONTRACT_ADDRESS || '0x2D73e5a6980CC47C5F3316B49FBaC6bEC51aF627') as Address;

// Event types
export interface SessionCreatedEvent {
  sessionId: number;
  creator: Address;
  tokenAddress: Address;
  entryFee: bigint;
  title: string;
}

export interface PlayerJoinedEvent {
  sessionId: number;
  player: Address;
}

export interface PrizeDepositedEvent {
  sessionId: number;
  sponsor: Address;
  amount: bigint;
}

export interface WinnerRegisteredEvent {
  sessionId: number;
  winner: Address;
  position: number;
}

export interface PrizesDistributedEvent {
  sessionId: number;
  totalDistributed: bigint;
}

export interface GameEvents {
  sessionCreated: SessionCreatedEvent[];
  playersJoined: PlayerJoinedEvent[];
  prizesDeposited: PrizeDepositedEvent[];
  winnersRegistered: WinnerRegisteredEvent[];
  prizesDistributed: PrizesDistributedEvent[];
}

const BINGO_ABI = [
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
  }
] as const;

export function useBingoEvents() {
  const [events, setEvents] = useState<GameEvents>({
    sessionCreated: [],
    playersJoined: [],
    prizesDeposited: [],
    winnersRegistered: [],
    prizesDistributed: [],
  });

  // Watch SessionCreated events
  useWatchContractEvent({
    address: BINGO_CONTRACT_ADDRESS,
    abi: BINGO_ABI,
    eventName: 'SessionCreated',
    onLogs(logs) {
      logs.forEach((log) => {
        const { sessionId, creator, tokenAddress, entryFee, title } = log.args;
        if (sessionId && creator && tokenAddress && entryFee !== undefined && title) {
          const event: SessionCreatedEvent = {
            sessionId: Number(sessionId),
            creator: creator as Address,
            tokenAddress: tokenAddress as Address,
            entryFee: entryFee as bigint,
            title: title as string,
          };
          
          console.log('🎮 SessionCreated event:', event);
          
          setEvents(prev => ({
            ...prev,
            sessionCreated: [...prev.sessionCreated, event].slice(-50), // Keep last 50 events
          }));
        }
      });
    },
  });

  // Watch PlayerJoined events
  useWatchContractEvent({
    address: BINGO_CONTRACT_ADDRESS,
    abi: BINGO_ABI,
    eventName: 'PlayerJoined',
    onLogs(logs) {
      logs.forEach((log) => {
        const { sessionId, player } = log.args;
        if (sessionId && player) {
          const event: PlayerJoinedEvent = {
            sessionId: Number(sessionId),
            player: player as Address,
          };
          
          console.log('👥 PlayerJoined event:', event);
          
          setEvents(prev => ({
            ...prev,
            playersJoined: [...prev.playersJoined, event].slice(-100),
          }));
        }
      });
    },
  });

  // Watch PrizeDeposited events
  useWatchContractEvent({
    address: BINGO_CONTRACT_ADDRESS,
    abi: BINGO_ABI,
    eventName: 'PrizeDeposited',
    onLogs(logs) {
      logs.forEach((log) => {
        const { sessionId, sponsor, amount } = log.args;
        if (sessionId && sponsor && amount !== undefined) {
          const event: PrizeDepositedEvent = {
            sessionId: Number(sessionId),
            sponsor: sponsor as Address,
            amount: amount as bigint,
          };
          
          console.log('💰 PrizeDeposited event:', event);
          
          setEvents(prev => ({
            ...prev,
            prizesDeposited: [...prev.prizesDeposited, event].slice(-100),
          }));
        }
      });
    },
  });

  // Watch WinnerRegistered events
  useWatchContractEvent({
    address: BINGO_CONTRACT_ADDRESS,
    abi: BINGO_ABI,
    eventName: 'WinnerRegistered',
    onLogs(logs) {
      logs.forEach((log) => {
        const { sessionId, winner, position } = log.args;
        if (sessionId && winner && position !== undefined) {
          const event: WinnerRegisteredEvent = {
            sessionId: Number(sessionId),
            winner: winner as Address,
            position: Number(position),
          };
          
          console.log('🏆 WinnerRegistered event:', event);
          
          setEvents(prev => ({
            ...prev,
            winnersRegistered: [...prev.winnersRegistered, event].slice(-100),
          }));
        }
      });
    },
  });

  // Watch PrizesDistributed events
  useWatchContractEvent({
    address: BINGO_CONTRACT_ADDRESS,
    abi: BINGO_ABI,
    eventName: 'PrizesDistributed',
    onLogs(logs) {
      logs.forEach((log) => {
        const { sessionId, totalDistributed } = log.args;
        if (sessionId && totalDistributed !== undefined) {
          const event: PrizesDistributedEvent = {
            sessionId: Number(sessionId),
            totalDistributed: totalDistributed as bigint,
          };
          
          console.log('💰 PrizesDistributed event:', event);
          
          setEvents(prev => ({
            ...prev,
            prizesDistributed: [...prev.prizesDistributed, event].slice(-50),
          }));
        }
      });
    },
  });

  // Get events for specific session
  const getSessionEvents = useCallback((sessionId: number) => {
    return {
      created: events.sessionCreated.find(e => e.sessionId === sessionId),
      players: events.playersJoined.filter(e => e.sessionId === sessionId),
      prizes: events.prizesDeposited.filter(e => e.sessionId === sessionId),
      winners: events.winnersRegistered.filter(e => e.sessionId === sessionId),
      distributed: events.prizesDistributed.find(e => e.sessionId === sessionId),
    };
  }, [events]);

  // Clear old events
  const clearOldEvents = useCallback(() => {
    setEvents({
      sessionCreated: [],
      playersJoined: [],
      prizesDeposited: [],
      winnersRegistered: [],
      prizesDistributed: [],
    });
  }, []);

  return {
    events,
    getSessionEvents,
    clearOldEvents,
  };
}