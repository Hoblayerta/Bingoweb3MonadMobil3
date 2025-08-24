"use client";

import { useState } from 'react';
import { useAccount } from 'wagmi';
import { useBingoContract } from '../hooks/useBingoContract';
import { Button } from './DemoComponents';

interface CreateGameModalProps {
  onClose: () => void;
  onGameCreated: (sessionId: number) => void;
}

export function CreateGameModal({ onClose, onGameCreated }: CreateGameModalProps) {
  useAccount(); // Keep hook call for potential side effects
  const { createGame, isLoading } = useBingoContract();

  const [gameTitle, setGameTitle] = useState('');
  const [entryFee, setEntryFee] = useState('0');
  const [initialPrize, setInitialPrize] = useState('0');
  const [gameType, setGameType] = useState<'free' | 'paid'>('free');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!gameTitle.trim()) return;
    
    try {
      console.log('🎮 Creating new bingo game...');
      
      // Create the game session
      const tx = await createGame(
        gameTitle.trim(),
        gameType === 'paid' ? entryFee : '0',
        '0x0000000000000000000000000000000000000000' // Native MON
      );

      console.log('✅ Game created successfully:', tx);
      
      // Close modal and redirect to game
      onClose();
      
      // For demo purposes, redirect to a test session
      // In production, you'd get the actual session ID from the transaction
      onGameCreated(1);
      
    } catch (error) {
      console.error('❌ Error creating game:', error);
      alert(`Error creating game: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm animate-fade-in overflow-y-auto">
      <div className="min-h-screen flex items-center justify-center p-4">
        <div className="bg-gradient-to-br from-gray-900 via-purple-900 to-gray-900 rounded-3xl p-8 max-w-md w-full border border-purple-500/20 shadow-2xl animate-scale-in my-8">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-gradient-to-r from-pink-500 to-purple-600 rounded-full mb-4">
            <span className="text-2xl">🎯</span>
          </div>
          <h2 className="text-2xl font-bold bg-gradient-to-r from-yellow-400 to-pink-500 bg-clip-text text-transparent mb-2">
            Crear Nueva Partida
          </h2>
          <p className="text-white/60 text-sm">
            Configura tu partida de Mini Bingo
          </p>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Game Title */}
          <div>
            <label className="block text-white/80 text-sm font-medium mb-2">
              Nombre de la Partida
            </label>
            <input
              type="text"
              value={gameTitle}
              onChange={(e) => setGameTitle(e.target.value)}
              placeholder="Ej: Bingo Viernes Noche"
              className="w-full px-4 py-3 bg-white/10 border border-white/20 rounded-xl text-white placeholder:text-white/40 focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 focus:outline-none transition-all"
              required
            />
          </div>

          {/* Game Type */}
          <div>
            <label className="block text-white/80 text-sm font-medium mb-3">
              Tipo de Partida
            </label>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setGameType('free')}
                className={`p-4 rounded-xl border transition-all ${
                  gameType === 'free'
                    ? 'bg-green-500/20 border-green-500 text-green-400'
                    : 'bg-white/5 border-white/20 text-white/60 hover:border-white/40'
                }`}
              >
                <div className="text-xl mb-2">🎮</div>
                <div className="font-medium">Gratis</div>
                <div className="text-xs opacity-70">Sin costo de entrada</div>
              </button>
              <button
                type="button"
                onClick={() => setGameType('paid')}
                className={`p-4 rounded-xl border transition-all ${
                  gameType === 'paid'
                    ? 'bg-yellow-500/20 border-yellow-500 text-yellow-400'
                    : 'bg-white/5 border-white/20 text-white/60 hover:border-white/40'
                }`}
              >
                <div className="text-xl mb-2">💰</div>
                <div className="font-medium">Con Premio</div>
                <div className="text-xs opacity-70">Costo de entrada</div>
              </button>
            </div>
          </div>

          {/* Entry Fee (if paid) */}
          {gameType === 'paid' && (
            <div>
              <label className="block text-white/80 text-sm font-medium mb-2">
                Costo de Entrada (MON)
              </label>
              <input
                type="number"
                value={entryFee}
                onChange={(e) => setEntryFee(e.target.value)}
                placeholder="0.1"
                step="0.01"
                min="0"
                className="w-full px-4 py-3 bg-white/10 border border-white/20 rounded-xl text-white placeholder:text-white/40 focus:border-yellow-500 focus:ring-2 focus:ring-yellow-500/20 focus:outline-none transition-all"
              />
            </div>
          )}

          {/* Initial Prize Pool */}
          <div>
            <label className="block text-white/80 text-sm font-medium mb-2">
              Premio Inicial (Opcional)
            </label>
            <input
              type="number"
              value={initialPrize}
              onChange={(e) => setInitialPrize(e.target.value)}
              placeholder="0"
              step="0.01"
              min="0"
              className="w-full px-4 py-3 bg-white/10 border border-white/20 rounded-xl text-white placeholder:text-white/40 focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 focus:outline-none transition-all"
            />
          </div>

          {/* Info Card */}
          <div className="bg-blue-500/10 border border-blue-500/20 rounded-xl p-4">
            <div className="flex items-start space-x-3">
              <div className="text-blue-400 text-xl flex-shrink-0">ℹ️</div>
              <div className="text-blue-300 text-sm">
                <div className="font-medium mb-1">Reglas del Juego:</div>
                <ul className="space-y-1 text-xs opacity-80">
                  <li>• 24 cartas barajeadas (1-24)</li>
                  <li>• Cada jugador recibe 9 cartas (3x3)</li>
                  <li>• Duración: 60 segundos</li>
                  <li>• Gana completando tu tablero</li>
                </ul>
              </div>
            </div>
          </div>

          {/* Actions */}
          <div className="flex space-x-3 pt-4">
            <Button
              type="button"
              onClick={onClose}
              variant="ghost"
              className="flex-1 border border-white/20 hover:border-white/40"
            >
              Cancelar
            </Button>
            <Button
              type="submit"
              variant="primary"
              disabled={Boolean(!gameTitle.trim() || isLoading)}
              className="flex-1 bg-gradient-to-r from-pink-500 to-purple-600 hover:from-pink-600 hover:to-purple-700 shadow-lg"
            >
              {isLoading ? (
                <div className="flex items-center justify-center">
                  <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin mr-2"></div>
                  Creando...
                </div>
              ) : (
                '🚀 Crear Partida'
              )}
            </Button>
          </div>
        </form>
        </div>
      </div>

      {/* Custom Styles */}
      <style jsx>{`
        @keyframes fade-in {
          from { opacity: 0; }
          to { opacity: 1; }
        }
        
        @keyframes scale-in {
          from { 
            opacity: 0; 
            transform: scale(0.95) translateY(20px); 
          }
          to { 
            opacity: 1; 
            transform: scale(1) translateY(0); 
          }
        }
        
        .animate-fade-in {
          animation: fade-in 0.2s ease-out;
        }
        
        .animate-scale-in {
          animation: scale-in 0.3s ease-out;
        }
      `}</style>
    </div>
  );
}