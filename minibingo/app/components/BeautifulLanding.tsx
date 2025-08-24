"use client";

import { useState } from 'react';
import { useAccount } from 'wagmi';
import { Button } from './DemoComponents';
import { CreateGameModal } from './CreateGameModal';

interface BeautifulLandingProps {
  onGameStart: (sessionId: number) => void;
}

export function BeautifulLanding({ onGameStart }: BeautifulLandingProps) {
  const { address } = useAccount();
  const [showCreateModal, setShowCreateModal] = useState(false);

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-900 via-blue-900 to-indigo-900 relative overflow-hidden">
      {/* Animated Background Elements */}
      <div className="absolute inset-0 overflow-hidden">
        <div className="absolute -top-40 -right-40 w-80 h-80 rounded-full bg-gradient-to-r from-pink-400 to-purple-600 opacity-20 animate-pulse"></div>
        <div className="absolute -bottom-40 -left-40 w-96 h-96 rounded-full bg-gradient-to-r from-blue-400 to-cyan-600 opacity-20 animate-pulse animation-delay-2000"></div>
        <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-64 h-64 rounded-full bg-gradient-to-r from-yellow-400 to-orange-600 opacity-10 animate-pulse animation-delay-4000"></div>
      </div>

      {/* Main Content */}
      <div className="relative z-10 flex flex-col items-center justify-center min-h-screen p-4">
        {/* Hero Section */}
        <div className="text-center mb-12 max-w-4xl">
          <div className="mb-8">
            <div className="inline-flex items-center justify-center w-24 h-24 bg-gradient-to-r from-yellow-400 to-orange-500 rounded-full mb-6 shadow-2xl animate-bounce">
              <span className="text-4xl">🎯</span>
            </div>
          </div>
          
          <h1 className="text-6xl md:text-8xl font-bold bg-gradient-to-r from-yellow-400 via-pink-500 to-purple-600 bg-clip-text text-transparent mb-6 animate-fade-in">
            MINI BINGO
          </h1>
          
          <p className="text-xl md:text-2xl text-white/80 mb-4 animate-fade-in-delay-1">
            🚀 Juego revolucionario en Monad Testnet
          </p>
          
          <p className="text-lg text-white/60 mb-8 max-w-2xl mx-auto animate-fade-in-delay-2">
            Sistema único de 24 cartas • Tableros 3x3 • 60 segundos de pura adrenalina
          </p>

          {/* Stats */}
          <div className="flex justify-center space-x-8 mb-12 text-white/70">
            <div className="text-center animate-fade-in-delay-3">
              <div className="text-2xl font-bold text-yellow-400">24</div>
              <div className="text-sm">Cartas Únicas</div>
            </div>
            <div className="text-center animate-fade-in-delay-4">
              <div className="text-2xl font-bold text-pink-400">60s</div>
              <div className="text-sm">Duración</div>
            </div>
            <div className="text-center animate-fade-in-delay-5">
              <div className="text-2xl font-bold text-purple-400">3x3</div>
              <div className="text-sm">Tablero</div>
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-col sm:flex-row gap-6 mb-12">
          {address ? (
            <Button
              onClick={() => setShowCreateModal(true)}
              variant="primary"
              size="lg"
              className="px-12 py-4 text-xl font-bold bg-gradient-to-r from-pink-500 to-purple-600 hover:from-pink-600 hover:to-purple-700 shadow-2xl hover:shadow-pink-500/25 transform hover:scale-105 transition-all duration-300 animate-pulse-soft"
            >
              🎮 Crear Partida
            </Button>
          ) : (
            <div className="text-center">
              <div className="text-yellow-400 text-lg mb-2">⚡ Conecta tu wallet</div>
              <div className="text-white/60 text-sm">Para empezar a jugar</div>
            </div>
          )}
        </div>

        {/* Game Features */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 max-w-6xl w-full">
          <div className="bg-white/10 backdrop-blur-md rounded-2xl p-6 text-center border border-white/20 hover:border-pink-500/50 transition-all duration-300 hover:transform hover:scale-105">
            <div className="w-16 h-16 bg-gradient-to-r from-yellow-400 to-orange-500 rounded-full flex items-center justify-center mx-auto mb-4">
              <span className="text-2xl">🎴</span>
            </div>
            <h3 className="text-xl font-bold text-white mb-2">Sistema Único</h3>
            <p className="text-white/70">
              24 cartas barajeadas determinan el destino. Cada partida es completamente diferente.
            </p>
          </div>

          <div className="bg-white/10 backdrop-blur-md rounded-2xl p-6 text-center border border-white/20 hover:border-blue-500/50 transition-all duration-300 hover:transform hover:scale-105">
            <div className="w-16 h-16 bg-gradient-to-r from-blue-400 to-cyan-500 rounded-full flex items-center justify-center mx-auto mb-4">
              <span className="text-2xl">⚡</span>
            </div>
            <h3 className="text-xl font-bold text-white mb-2">Súper Rápido</h3>
            <p className="text-white/70">
              60 segundos de intensidad máxima. Cartas cada 2.5s. Gana completando tu tablero 3x3.
            </p>
          </div>

          <div className="bg-white/10 backdrop-blur-md rounded-2xl p-6 text-center border border-white/20 hover:border-purple-500/50 transition-all duration-300 hover:transform hover:scale-105">
            <div className="w-16 h-16 bg-gradient-to-r from-purple-400 to-pink-500 rounded-full flex items-center justify-center mx-auto mb-4">
              <span className="text-2xl">💰</span>
            </div>
            <h3 className="text-xl font-bold text-white mb-2">Auto-Premios</h3>
            <p className="text-white/70">
              Los premios se distribuyen automáticamente al finalizar. Sin intermediarios.
            </p>
          </div>
        </div>

        {/* Blockchain Info */}
        <div className="mt-12 text-center">
          <div className="inline-flex items-center bg-white/10 backdrop-blur-md rounded-full px-6 py-3 border border-white/20">
            <div className="w-3 h-3 bg-green-400 rounded-full mr-3 animate-pulse"></div>
            <span className="text-white/80 text-sm">Powered by Monad Testnet</span>
          </div>
        </div>
      </div>

      {/* Create Game Modal */}
      {showCreateModal && (
        <CreateGameModal
          onClose={() => setShowCreateModal(false)}
          onGameCreated={onGameStart}
        />
      )}

      {/* Custom Styles */}
      <style jsx>{`
        @keyframes fade-in {
          from { opacity: 0; transform: translateY(20px); }
          to { opacity: 1; transform: translateY(0); }
        }
        
        .animate-fade-in {
          animation: fade-in 1s ease-out;
        }
        
        .animate-fade-in-delay-1 {
          animation: fade-in 1s ease-out 0.2s both;
        }
        
        .animate-fade-in-delay-2 {
          animation: fade-in 1s ease-out 0.4s both;
        }
        
        .animate-fade-in-delay-3 {
          animation: fade-in 1s ease-out 0.6s both;
        }
        
        .animate-fade-in-delay-4 {
          animation: fade-in 1s ease-out 0.8s both;
        }
        
        .animate-fade-in-delay-5 {
          animation: fade-in 1s ease-out 1s both;
        }
        
        .animation-delay-2000 {
          animation-delay: 2s;
        }
        
        .animation-delay-4000 {
          animation-delay: 4s;
        }
        
        @keyframes pulse-soft {
          0%, 100% { box-shadow: 0 0 20px rgba(236, 72, 153, 0.3); }
          50% { box-shadow: 0 0 40px rgba(236, 72, 153, 0.6); }
        }
        
        .animate-pulse-soft {
          animation: pulse-soft 2s ease-in-out infinite;
        }
      `}</style>
    </div>
  );
}