"use client";

import { useFrame } from '@/components/farcaster-provider'
import { WalletConnection } from '@/components/WalletConnection'
import { useEffect, useMemo, useState, useCallback } from "react";
import { useAccount } from "wagmi";
import { Button } from "./components/DemoComponents";
import { Icon } from "./components/DemoComponents";
import { BingoGamePlay } from "./components/BingoGamePlay";
import { GameLobby } from "./components/GameLobby";
import { BeautifulLanding } from "./components/BeautifulLanding";

export default function App() {
  const { context, actions, isSDKLoaded } = useFrame();
  useAccount(); // Keep hook call for potential side effects
  
  const [frameAdded, setFrameAdded] = useState(false);
  const [activeTab, setActiveTab] = useState("home");
  const [currentSessionId, setCurrentSessionId] = useState<number | null>(null);

  useEffect(() => {
    if (isSDKLoaded && actions) {
      actions.ready().catch(console.error);
    }
  }, [isSDKLoaded, actions]);

  const handleAddFrame = useCallback(async () => {
    if (actions?.addFrame) {
      const frameAdded = await actions.addFrame();
      setFrameAdded(Boolean(frameAdded));
    }
  }, [actions]);

  const saveFrameButton = useMemo(() => {
    if (context && !context.client.added) {
      return (
        <Button
          variant="ghost"
          size="sm"
          onClick={handleAddFrame}
          className="text-[var(--app-accent)] p-4"
          icon={<Icon name="plus" size="sm" />}
        >
          Save Frame
        </Button>
      );
    }

    if (frameAdded) {
      return (
        <div className="flex items-center space-x-1 text-sm font-medium text-[#0052FF] animate-fade-out">
          <Icon name="check" size="sm" className="text-[#0052FF]" />
          <span>Saved</span>
        </div>
      );
    }

    return null;
  }, [context, frameAdded, handleAddFrame]);

  const startNewGame = useCallback((sessionId: number) => {
    setCurrentSessionId(sessionId);
    setActiveTab("game");
  }, []);

  // const handleGameEnd = useCallback((winners: string[]) => {
  //   // Handle game end - could trigger smart contract distribution here
  //   console.log("Game ended with winners:", winners);
  //   // Return to lobby after game ends
  //   setActiveTab("lobby");
  //   setCurrentSessionId(null);
  // }, []);

  const backToLobby = useCallback(() => {
    setActiveTab("lobby");
    setCurrentSessionId(null);
  }, []);

  return (
    <div className="flex flex-col min-h-screen font-sans">
      {activeTab === "home" && (
        <>
          {/* Floating Header for Home */}
          <div className="fixed top-4 left-4 right-4 z-40 flex justify-between items-center">
            <WalletConnection />
            {saveFrameButton}
          </div>
          <BeautifulLanding onGameStart={startNewGame} />
        </>
      )}

      {activeTab !== "home" && (
        <div className="w-full max-w-6xl mx-auto px-4 py-3">
          <header className="flex justify-between items-center mb-3 h-11">
            <div>
              <div className="flex items-center space-x-2">
                <WalletConnection />
              </div>
            </div>
            <div className="flex items-center space-x-2">
              {activeTab === "game" && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setActiveTab("home")}
                  className="text-[var(--app-foreground-muted)]"
                >
                  🏠 Home
                </Button>
              )}
              {saveFrameButton}
            </div>
          </header>

          <main className="flex-1 text-[var(--app-foreground)]">
            {activeTab === "lobby" && (
              <GameLobby onGameStart={startNewGame} />
            )}


          {activeTab === "game" && currentSessionId && (
            <BingoGamePlay
              sessionId={currentSessionId.toString()}
              onBackToLobby={backToLobby}
            />
          )}
          </main>

          <footer className="mt-6 pt-4 flex justify-center">
            <Button
              variant="ghost"
              size="sm"
              className="text-[var(--ock-text-foreground-muted)] text-xs"
              onClick={() => actions?.openUrl && actions.openUrl("https://docs.monad.xyz")}
            >
              Built on Monad Testnet
            </Button>
          </footer>
        </div>
      )}
    </div>
  );
}
